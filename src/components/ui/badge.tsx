import type * as React from 'react';
import { cn } from '@/lib/utils';

/*
 * Hackathon skin: a square label with a solid brand fill, like the Cohabs "Tag" chips.
 * `live` is the yellow "this is happening now" state. Each tone sets `--badge` (the dot colour) to the text colour.
 */
const tones = {
  neutral: 'border-border bg-muted text-foreground',
  live: 'border-[#3D5A45]/30 bg-[#C2E5CE] text-[#141413]',
  success: 'border-success bg-success text-success-foreground',
  warning: 'border-brand-amber bg-brand-amber text-black',
  danger: 'border-destructive bg-destructive text-destructive-foreground',
  info: 'border-brand-light-blue bg-brand-light-blue text-black',
  purple: 'border-brand-purple bg-brand-purple text-black'
};
export function Badge({
  tone = 'neutral',
  dot = false,
  pulse = false,
  className,
  children,
  ...props
}: React.ComponentProps<'span'> & {
  tone?: keyof typeof tones;
  /** Leading status dot in the text colour. */
  dot?: boolean;
  /** Softly pulses the dot, for live or in-progress states. Implies `dot`. */
  pulse?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-none border px-2.5 text-xs font-semibold [--badge:currentColor]',
        tones[tone],
        className
      )}
      {...props}
    >
      {dot || pulse ? (
        <span
          aria-hidden="true"
          className={cn(
            'size-1.5 shrink-0 rounded-full bg-[var(--badge)]',
            pulse && 'animate-[badge-pulse_2s_cubic-bezier(0.25,0.8,0.25,1)_infinite] motion-reduce:animate-none'
          )}
        />
      ) : null}
      {children}
    </span>
  );
}
