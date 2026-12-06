import { createContext } from 'react';
import type { BundleStore } from './store';

export const BundleStoreContext = createContext<BundleStore | null>(null);
