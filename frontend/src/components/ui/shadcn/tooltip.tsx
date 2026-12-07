/*
 * shadcn/ui Tooltip (https://ui.shadcn.com/docs/components/tooltip) adapted to TelSense:
 * same Radix primitive and composition API, styled with --ts-* tokens instead of Tailwind (the app has no Tailwind).
 */
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { forwardRef, type ComponentPropsWithoutRef, type ElementRef, type ReactNode } from 'react';
import { cx } from '../index';

export const TooltipProvider = TooltipPrimitive.Provider;
export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;

export const TooltipContent = forwardRef<ElementRef<typeof TooltipPrimitive.Content>, ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>>(
  ({ className, sideOffset = 6, ...props }, ref) => (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content ref={ref} sideOffset={sideOffset} className={cx('sc-tooltip', className)} {...props} />
    </TooltipPrimitive.Portal>
  ),
);
TooltipContent.displayName = 'TooltipContent';

/** Convenience: a term with a definition tooltip. The trigger is a real button so keyboard users get it too. */
export function Hint({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild><button type="button" className={cx('sc-hint', className)}>{children}</button></TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
