'use client';
import { Switch as BaseSwitch } from '@base-ui/react/switch';
import type * as React from 'react';
import { cn } from '@/lib/utils';

export type SwitchProps = React.ComponentProps<typeof BaseSwitch.Root>;
export function Switch({ className, ...props }: SwitchProps) {
  return (
    <BaseSwitch.Root
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-[#E2DDD4] outline-none',
        'transition-colors duration-200 ease-smooth',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'data-[checked]:bg-[#BDD1FF]',
        'disabled:cursor-not-allowed disabled:opacity-45',
        className,
      )}
      {...props}
    >
      <BaseSwitch.Thumb
        className="block size-5 translate-x-0.5 rounded-full bg-white shadow-xs transition-transform duration-200 ease-smooth data-[checked]:translate-x-[22px] motion-reduce:transition-none"
      />
    </BaseSwitch.Root>
  );
}
