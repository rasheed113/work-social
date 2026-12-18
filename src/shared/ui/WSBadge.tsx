import type { HTMLAttributes, ReactNode } from 'react';

export type WSBadgeStatus = 'live' | 'success' | 'warning' | 'pending' | 'error';

export interface WSBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  status?: WSBadgeStatus;
}

/** Shared status badge; status meaning is supplied by the calling feature. */
export function WSBadge({ children, status, ...spanProps }: WSBadgeProps) {
  return (
    <span
      {...spanProps}
      data-ws-component="badge"
      data-ws-status={status}
    >
      {children}
    </span>
  );
}
