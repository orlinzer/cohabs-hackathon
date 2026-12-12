'use client';
import { Switch as BaseSwitch } from '@base-ui/react/switch';
import type * as React from 'react';
import { cn } from '@/lib/utils';

export type SwitchProps = React.ComponentProps<typeof BaseSwitch.Root>;
export function Switch({ className, ...props }: SwitchProps) {
  return (
    <BaseSwitch.Root
      className={cn(
        'relative inline-flex h-[1.375rem] w-[2.375rem] shrink-0 cursor-pointer items-center outline-none',
        'border border-input bg-background',
        'transition-[background-color,border-color] duration-300 ease-smooth',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'data-[checked]:bg-[#3D5A45]',
        'disabled:cursor-not-allowed disabled:opacity-45',
        'rounded-none',
        className
      )}
      {...props}
    >
      <BaseSwitch.Thumb
        className="block size-[1.125rem] translate-x-px rounded-none bg-primary transition-transform duration-200 ease-smooth data-[checked]:translate-x-[17px] motion-reduce:transition-none"
      />
    </BaseSwitch.Root>
  );
}
