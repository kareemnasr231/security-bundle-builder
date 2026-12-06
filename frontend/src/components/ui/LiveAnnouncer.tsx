import { useCallback, useState, type ReactNode } from 'react';
import { AnnounceContext, type Announce } from './useAnnounce';

/**
 * One polite live region for the whole page. Components call `useAnnounce()` to report the
 * result of a user action. Each message is inserted as a new node, so repeating the same text
 * is announced again.
 */
export function LiveAnnouncerProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState({ id: 0, text: '' });

  const announce = useCallback<Announce>((text) => {
    setMessage((current) => ({ id: current.id + 1, text }));
  }, []);

  return (
    <AnnounceContext value={announce}>
      {children}
      <p role="status" aria-live="polite" className="sr-only" data-testid="live-announcer">
        <span key={message.id}>{message.text}</span>
      </p>
    </AnnounceContext>
  );
}
