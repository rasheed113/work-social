import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type WSButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'tertiary';

export interface WSButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: WSButtonVariant;
  size?: 'default' | 'compact';
  loading?: boolean;
}

/**
 * Shared Work Social button primitive.
 * Styling is supplied by universal-components.css; this component owns no
 * business action and forwards the caller's native button props unchanged.
 */
export function WSButton({
  children,
  variant,
  size = 'default',
  loading = false,
  disabled,
  ...buttonProps
}: WSButtonProps) {
  return (
    <button
      {...buttonProps}
      data-ws-component="button"
      data-ws-variant={variant}
      data-ws-size={size === 'compact' ? 'compact' : undefined}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
    >
      {children}
    </button>
  );
}
