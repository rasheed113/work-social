import type { HTMLAttributes, ReactNode } from 'react';

export type WSCardVariant = 'default' | 'command' | 'data' | 'action';

export interface WSCardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  variant?: WSCardVariant;
}

/** Shared semantic card surface; children and event handlers remain caller-owned. */
export function WSCard({ children, variant = 'default', ...sectionProps }: WSCardProps) {
  return (
    <section
      {...sectionProps}
      data-ws-component="card"
      data-ws-variant={variant === 'default' ? undefined : variant}
    >
      {children}
    </section>
  );
}
