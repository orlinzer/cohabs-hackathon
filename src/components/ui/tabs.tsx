'use client';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { cva, type VariantProps } from 'class-variance-authority';
import { type HTMLMotionProps, motion } from 'motion/react';
import type * as React from 'react';
import { transitions, useControlTransition } from '@/lib/motion';
import { cn } from '@/lib/utils';
export const Tabs = BaseTabs.Root;
const tabsListVariants = cva('relative inline-flex items-center', {
  variants: {
    variant: {
      /** A hairline rail with a cobalt rule gliding under the active tab. */
      default: 'gap-1 shadow-[inset_0_-1px_0_var(--color-border)]',
      /** Segmented control: a raised chip slides between tabs on a recessed track. */
      muted:
        'gap-1 rounded-none bg-muted p-1 shadow-[inset_0_0_0_1px_var(--color-border),inset_0_1px_2px_var(--color-border)]',
      /** No chrome at all — just the tabs and the rule. */
      ghost: 'gap-1'
    }
  },
  defaultVariants: {
    variant: 'default'
  }
});
/**
 * The indicator is the same element in every variant, restyled — which is what
 * lets it animate between tabs. The `muted` variant grows it to a full-height
 * block behind the active tab instead of a rule beneath it.
 */
const tabsIndicatorVariants = cva('absolute left-0 z-0', {
  variants: {
    variant: {
      default: 'bottom-0 h-0.5 rounded-none bg-primary',
      muted:
        'inset-y-1 rounded-control bg-popover shadow-[0_1px_2px_var(--color-border),0_2px_8px_-2px_var(--shadow-color),inset_0_1px_0_var(--edge-highlight)]',
      ghost: 'bottom-0 h-0.5 rounded-none bg-primary'
    }
  },
  defaultVariants: {
    variant: 'default'
  }
});
export type TabsVariant = NonNullable<VariantProps<typeof tabsListVariants>['variant']>;
export function TabsList({
  className,
  variant,
  children,
  ...props
}: React.ComponentProps<typeof BaseTabs.List> & VariantProps<typeof tabsListVariants>) {
  return (
    <BaseTabs.List
      data-variant={variant ?? 'default'}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    >
      {children}
      <TabsIndicator variant={variant} />
    </BaseTabs.List>
  );
}
export function TabsIndicator({
  className,
  variant,
  ...props
}: React.ComponentProps<typeof BaseTabs.Indicator> & VariantProps<typeof tabsIndicatorVariants>) {
  return (
    <BaseTabs.Indicator
      data-slot="tabs-indicator"
      className={cn(
        // Stays CSS rather than Motion: Base UI publishes the active tab's box as
        // CSS variables, and Motion can't re-run an animation when the value
        // behind a `var()` changes — the target string never changes. A CSS
        // transition re-reads the variable on every update, so it tracks properly.
        'w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)]',
        'transition-[translate,width] duration-300 ease-glide motion-reduce:transition-none',
        tabsIndicatorVariants({ variant }),
        className
      )}
      {...props}
    />
  );
}
export function TabsTab({ className, ...props }: React.ComponentProps<typeof BaseTabs.Tab>) {
  return (
    <BaseTabs.Tab
      className={cn(
        'relative z-10 cursor-pointer px-3 py-2.5 text-sm font-medium tracking-[-0.01em] text-muted-foreground outline-none',
        'transition-colors duration-200 ease-smooth',
        'in-data-[variant=muted]:rounded-control in-data-[variant=muted]:py-1.5',
        'hover:text-foreground',
        'focus-visible:outline-2 focus-visible:outline-ring focus-visible:ring-inset',
        'data-[active]:text-foreground',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
        className
      )}
      {...props}
    />
  );
}
export function TabsPanel({ className, ...props }: React.ComponentProps<typeof BaseTabs.Panel>) {
  const transition = useControlTransition(transitions.enter);
  return (
    <BaseTabs.Panel
      className={cn('mt-4 outline-none focus-visible:ring-[3px] focus-visible:ring-[#BDD1FF] focus-visible:outline-2 focus-visible:outline-ring', className)}
      render={(panelProps, state) => (
        <motion.div
          // Base UI's props carry DOM animation handlers whose types differ from Motion's; the panel uses neither.
          {...(panelProps as unknown as HTMLMotionProps<'div'>)}
          // Panels are unmounted while inactive (Base UI's default), so the
          // incoming one mounts fresh and needs a real `initial` to fade from.
          // `initial={false}` would land it at full opacity with nothing to play.
          // The panel reports `hidden` rather than an open flag.
          initial={{ opacity: 0, y: 6, filter: 'blur(3px)' }}
          animate={{
            opacity: state.hidden ? 0 : 1,
            y: state.hidden ? 6 : 0,
            filter: state.hidden ? 'blur(3px)' : 'blur(0px)'
          }}
          transition={transition}
        />
      )}
      {...props}
    />
  );
}
export { tabsIndicatorVariants, tabsListVariants };
