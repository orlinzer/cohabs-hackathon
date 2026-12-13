import type * as React from 'react';
import { cn } from '@/lib/utils';
import { LOGOS, type LogoVariant } from './logo-data';

export type LogoProps = Omit<React.ComponentProps<'svg'>, 'children'> & {
  /** `primary` is the capsule wordmark, `secondary` its alternative, `compact` the round symbol. */
  variant?: LogoVariant;
  /**
   * Brand rule: keep the logotype as it is, no other colours and no shadows. Only the approved black and white
   * versions are offered; use `white` on a black or photo background.
   */
  tone?: 'black' | 'white';
  /** Accessible name. Pass an empty string when the logo is decorative next to a visible "Cohabs". */
  title?: string;
};

/**
 * The official Cohabs logo (2026), drawn from the brand SVGs. The height follows the text size of its parent unless
 * you set `className="h-8"`. Leave clear space of at least one logo-height around it; do not stretch, tint or add
 * effects (see the Brand Assets "Logotypes" page).
 */
export function Logo({ variant = 'primary', tone = 'black', title = 'Cohabs', className, ...props }: LogoProps) {
  const logo = LOGOS[variant];
  return (
    <svg
      viewBox={logo.viewBox}
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      className={cn('h-8 w-auto shrink-0', tone === 'white' ? 'text-white' : 'text-black', className)}
      {...props}
    >
      {logo.paths.map((d) => (
        <path key={d.slice(0, 24)} d={d} fill="currentColor" />
      ))}
    </svg>
  );
}
