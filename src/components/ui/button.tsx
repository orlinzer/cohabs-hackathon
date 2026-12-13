'use client';
import { Button as BaseButton } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';

import type * as React from 'react';

import { cn } from '@/lib/utils';

/*
 * Hackathon skin (re-skinned from internet-ui):
 * - square, flat, black by default; brand yellow for the one highlighted action on a screen;
 * - hover lifts the button 2px with a hard shadow, press settles it back. Both are dropped under reduced motion
 *   (the global reduced-motion rule in theme/globals.css zeroes the transition).
 */
const buttonVariants = cva(
  [
    // The radius lives here, not only on <Button>, so links styled with buttonVariants() match.
    'ui-control inline-flex cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-control border font-semibold outline-none',
    'transition-[background-color,border-color,color,box-shadow,translate] duration-200 ease-smooth',
    'hover:-translate-y-0.5 hover:shadow-[0_3px_0_rgb(0_0_0/0.25)] active:translate-y-0 active:shadow-none active:duration-75',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45',
    '[&_svg]:size-4 [&_svg]:shrink-0'
  ],
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        highlight: 'border-transparent bg-[#3D5A45] text-white hover:bg-[#2E4A3E]',
        outline: 'border-input bg-transparent text-foreground hover:bg-background',
        ghost:
          'border-transparent bg-transparent text-foreground shadow-none hover:translate-y-0 hover:bg-accent hover:shadow-none',
        destructive: 'border-transparent bg-destructive text-destructive-foreground',
        link: 'h-auto border-transparent bg-transparent p-0 text-foreground underline underline-offset-4 shadow-none hover:translate-y-0 hover:no-underline hover:shadow-none'
      },
      size: {
        default: 'h-10 px-4 text-sm',
        sm: 'h-8 px-3 text-[13px]',
        lg: 'h-12 px-6 text-base',
        icon: 'size-10'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
);
export interface ButtonProps extends React.ComponentProps<typeof BaseButton>, VariantProps<typeof buttonVariants> {}
export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <BaseButton className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
export { buttonVariants };
