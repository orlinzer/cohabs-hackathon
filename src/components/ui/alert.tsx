import type * as React from 'react';
import { cn } from '@/lib/utils';

/** Each tone sets `--alert`; the surface is a faint wash of it with a matching hairline. */
const tones = {
  info: '[--alert:var(--color-info)]',
  success: '[--alert:var(--color-success)]',
  warning: '[--alert:var(--color-warning)]',
  danger: '[--alert:var(--color-destructive)]'
};
/**
 * Inline feedback. Put a leading icon first and it is laid out in its own column
 * and tinted with the tone; `strong` reads as the title.
 */
export function Alert({
  tone = 'info',
  className,
  role,
  ...props
}: React.ComponentProps<'div'> & { tone?: keyof typeof tones }) {
  return (
    <div
      role={role ?? (tone === 'danger' ? 'alert' : undefined)}
      className={cn(
        'rounded-control border px-4 py-3 text-sm leading-6 text-foreground',
        'border-[color-mix(in_oklab,var(--alert)_24%,transparent)] bg-[color-mix(in_oklab,var(--alert)_7%,var(--color-popover))]',
        'has-[>svg:first-child]:grid has-[>svg:first-child]:grid-cols-[auto_1fr] has-[>svg:first-child]:gap-x-3',
        '[&>svg:first-child]:row-span-full [&>svg:first-child]:mt-[0.1875rem] [&>svg:first-child]:size-[1.125rem] [&>svg:first-child]:text-[var(--alert)] [&>svg:first-child~*]:col-start-2',
        '[&_strong]:font-semibold [&_p]:text-muted-foreground',
        tones[tone],
        className
      )}
      {...props}
    />
  );
}
