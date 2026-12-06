import { createContext, useContext } from 'react';

export type Announce = (message: string) => void;

export const AnnounceContext = createContext<Announce>(() => undefined);

/** Announces a message through the nearest <LiveAnnouncerProvider> (a no-op without one). */
export function useAnnounce(): Announce {
  return useContext(AnnounceContext);
}
