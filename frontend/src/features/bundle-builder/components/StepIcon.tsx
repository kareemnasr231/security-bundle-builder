import { ProductImage } from '@/components/ui/ProductImage';
import type { StepIcon as StepIconName } from '@/services/catalog/schema';

/** Step icons are decorative next to the step title. */
export function StepIcon({ icon }: { icon: StepIconName }) {
  return (
    <ProductImage
      src={`/images/icons/step-${icon}.svg`}
      alt=""
      className="size-20 shrink-0 md:size-26 wide:size-30"
    />
  );
}
