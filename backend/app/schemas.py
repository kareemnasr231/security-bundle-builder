"""Pydantic contract for the canonical catalog (shared/catalog.json).

Mirrors the frontend Zod schema (frontend/src/services/catalog/schema.ts): the same fields,
camelCase names, integer cents, closed objects and cross-reference checks. Optional fields
that are absent in the JSON stay absent in responses (serialize with ``exclude_unset``).
"""

from __future__ import annotations

from collections import Counter
from typing import Annotated, Literal, Self

from pydantic import (
    AfterValidator,
    AnyUrl,
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)
from pydantic.alias_generators import to_camel

ID_PATTERN = r"^[a-z0-9]+(?:-[a-z0-9]+)*$"
LINE_KEY_SEPARATOR = ":"
CONFIGURATION_VERSION = 1

Id = Annotated[str, StringConstraints(pattern=ID_PATTERN)]
NonEmpty = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Cents = Annotated[int, Field(strict=True, ge=0)]
PositiveInt = Annotated[int, Field(strict=True, gt=0)]


def _valid_url(value: str) -> str:
    AnyUrl(value)
    return value


Url = Annotated[str, AfterValidator(_valid_url)]


class ContractModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel, populate_by_name=True, extra="forbid", frozen=True
    )

    @model_validator(mode="before")
    @classmethod
    def _reject_null(cls, data: object) -> object:
        # Zod's .optional() accepts an absent field but not null; reject null to match.
        if isinstance(data, dict):
            nulls = [str(key) for key, value in data.items() if value is None]
            if nulls:
                raise ValueError(f"null is not allowed ({', '.join(nulls)}); omit the field")
        return data


class Image(ContractModel):
    src: NonEmpty
    alt: str  # empty string marks a decorative image
    # Presentation metadata: photo scale in the full-width card layout.
    full_width_scale: Annotated[float, Field(ge=0.5, le=2)] | None = None


class Variant(ContractModel):
    id: Id
    label: NonEmpty
    swatch: Image | None = None
    image: Image | None = None


class _PricingBase(ContractModel):
    price_cents: Cents
    compare_at_cents: Cents | None = None

    @model_validator(mode="after")
    def _compare_at_above_price(self) -> Self:
        if self.compare_at_cents is not None and self.compare_at_cents <= self.price_cents:
            raise ValueError("compareAtCents must be greater than priceCents")
        return self


class OneTimePricing(_PricingBase):
    type: Literal["one-time"]


class RecurringPricing(_PricingBase):
    type: Literal["recurring"]
    interval: Literal["month", "year"]


Pricing = Annotated[OneTimePricing | RecurringPricing, Field(discriminator="type")]


class LearnMore(ContractModel):
    label: NonEmpty
    href: Url | None = None


class Badge(ContractModel):
    label: NonEmpty


class Product(ContractModel):
    id: Id
    name: NonEmpty
    category_id: Id
    description: NonEmpty | None = None
    learn_more: LearnMore | None = None
    image: Image
    variants: Annotated[list[Variant], Field(min_length=1)] | None = None
    pricing: Pricing
    badge: Badge | None = None
    max_quantity: PositiveInt | None = None


class Category(ContractModel):
    id: Id
    review_label: NonEmpty
    compact_review_label: NonEmpty | None = None
    review_order: PositiveInt


class Step(ContractModel):
    id: Id
    title: NonEmpty
    icon: Literal["camera", "plan", "sensor", "protection"]
    category_id: Id


class BundleConfiguration(ContractModel):
    version: Literal[1]
    items: dict[str, PositiveInt]
    active_variant: dict[Id, Id]


class Shipping(ContractModel):
    label: NonEmpty
    price_cents: Cents
    compare_at_cents: Cents | None = None


def _duplicates(values: list[str]) -> list[str]:
    return sorted(value for value, count in Counter(values).items() if count > 1)


class Catalog(ContractModel):
    schema_version: Literal[1]
    currency: Literal["USD"]
    categories: Annotated[list[Category], Field(min_length=1)]
    steps: Annotated[list[Step], Field(min_length=1)]
    products: Annotated[list[Product], Field(min_length=1)]
    shipping: Shipping
    default_configuration: BundleConfiguration

    @model_validator(mode="after")
    def _check_integrity(self) -> Self:
        errors: list[str] = []
        for field, ids in (
            ("categories", [c.id for c in self.categories]),
            ("steps", [s.id for s in self.steps]),
            ("products", [p.id for p in self.products]),
        ):
            errors += [f'{field}: duplicate id "{dup}"' for dup in _duplicates(ids)]
        errors += [
            f"categories: duplicate reviewOrder {dup}"
            for dup in _duplicates([str(c.review_order) for c in self.categories])
        ]

        category_ids = {c.id for c in self.categories}
        errors += [
            f'steps: unknown category "{s.category_id}"'
            for s in self.steps
            if s.category_id not in category_ids
        ]
        errors += [
            f'steps: category "{dup}" is used by more than one step'
            for dup in _duplicates([s.category_id for s in self.steps])
        ]

        products = {p.id: p for p in self.products}
        for product in self.products:
            if product.category_id not in category_ids:
                errors.append(f'products: unknown category "{product.category_id}"')
            variant_ids = [v.id for v in product.variants or []]
            errors += [
                f'products: duplicate variant id "{dup}"' for dup in _duplicates(variant_ids)
            ]

        config = self.default_configuration
        for key, quantity in config.items.items():
            # Same rule as parseLineKey: "product" or "product:variant", never "product:".
            product_id, separator, variant_id = key.partition(LINE_KEY_SEPARATOR)
            product = products.get(product_id)
            if product is None or (
                variant_id not in {v.id for v in product.variants}
                if product.variants
                else bool(separator)
            ):
                errors.append(f'defaultConfiguration: line key "{key}" does not match the catalog')
            elif product.max_quantity is not None and quantity > product.max_quantity:
                errors.append(
                    f'defaultConfiguration: line key "{key}" exceeds maxQuantity '
                    f"{product.max_quantity}"
                )
        for product_id, variant_id in config.active_variant.items():
            product = products.get(product_id)
            if product is None or variant_id not in {v.id for v in product.variants or []}:
                errors.append(
                    f'defaultConfiguration: active variant "{product_id}:{variant_id}" '
                    "does not exist"
                )
        errors += [
            f'defaultConfiguration: product "{p.id}" has variants but no active variant'
            for p in self.products
            if p.variants and p.id not in config.active_variant
        ]

        if errors:
            raise ValueError("; ".join(errors))
        return self


class HealthResponse(BaseModel):
    status: Literal["ok"]


class ErrorResponse(BaseModel):
    detail: str
