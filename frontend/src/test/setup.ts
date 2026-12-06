import * as domMatchers from '@testing-library/jest-dom/matchers';
import { cleanup } from '@testing-library/react';
import { afterEach, expect } from 'vitest';

// Registered on the test-runner's own `expect` instance. (`@testing-library/jest-dom/vitest`
// extends the copy of vitest resolved from node_modules, which is not the instance tests use.)
expect.extend(domMatchers);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

// jsdom does not implement scrolling; the accordion's "Next" buttons scroll targets into view.
Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  writable: true,
  value: () => undefined,
});

// jsdom does not implement modal dialogs. Minimal stand-in: open/close state and the `close`
// event. Focus containment and focus return are covered by the Playwright specs.
Object.defineProperties(HTMLDialogElement.prototype, {
  showModal: {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = true;
    },
  },
  close: {
    configurable: true,
    value(this: HTMLDialogElement) {
      if (!this.open) return;
      this.open = false;
      this.dispatchEvent(new Event('close'));
    },
  },
});
