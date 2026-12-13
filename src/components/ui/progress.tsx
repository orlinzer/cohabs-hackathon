'use client';
import { Progress as BaseProgress } from '@base-ui/react/progress';
import type * as React from 'react';
import { cn } from '@/lib/utils';
export function Progress({ className, children, ...props }: React.ComponentProps<typeof BaseProgress.Root>) {
  return (
    <BaseProgress.Root className={cn('flex w-full flex-col gap-1', className)} {...props}>
      <BaseProgress.Track
        className={cn(
          'h-2.5 w-full overflow-hidden bg-border'
        )}
      >
        {/*
          Width stays in CSS: Base UI writes the filled width as an inline style
          from the current value, and a transition on that property is what makes
          value changes glide instead of jumping. Motion would need to own the
          width to animate it, and it has no access to the value.
        */}
        <BaseProgress.Indicator
          className={cn(
            'h-full bg-primary',
            'transition-[width] duration-700 ease-smooth motion-reduce:transition-none',
            'data-[indeterminate]:w-1/3 data-[indeterminate]:animate-[progress-indeterminate_1.5s_cubic-bezier(0.25,0.8,0.25,1)_infinite] motion-reduce:data-[indeterminate]:animate-none'
          )}
        />
      </BaseProgress.Track>
      {children}
    </BaseProgress.Root>
  );
}
export function ProgressLabel({ className, ...props }: React.ComponentProps<typeof BaseProgress.Label>) {
  return <BaseProgress.Label className={cn('text-[13px] font-medium text-foreground', className)} {...props} />;
}
export function ProgressValue({ className, ...props }: React.ComponentProps<typeof BaseProgress.Value>) {
  return <BaseProgress.Value className={cn('text-xs tabular-nums text-muted-foreground', className)} {...props} />;
}
