/*
 * shadcn/ui Dialog + Sheet (https://ui.shadcn.com/docs/components/dialog, /sheet) on Radix Dialog, styled with TelSense tokens.
 * Radix gives a real focus trap, inert background, Escape handling and focus return.
 * Note: the guided tour does not target these overlays (a modal Radix dialog makes the tour popover inert).
 */
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { forwardRef, type ComponentPropsWithoutRef, type ElementRef, type ReactNode } from 'react';
import { useI18n } from '../../../i18n';
import { cx } from '../index';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;
export const DialogTitle = forwardRef<ElementRef<typeof DialogPrimitive.Title>, ComponentPropsWithoutRef<typeof DialogPrimitive.Title>>(({ className, ...p }, ref) => <DialogPrimitive.Title ref={ref} className={cx('sc-title', className)} {...p} />);
DialogTitle.displayName = 'DialogTitle';
export const DialogDescription = forwardRef<ElementRef<typeof DialogPrimitive.Description>, ComponentPropsWithoutRef<typeof DialogPrimitive.Description>>(({ className, ...p }, ref) => <DialogPrimitive.Description ref={ref} className={cx('sc-desc', className)} {...p} />);
DialogDescription.displayName = 'DialogDescription';

type ContentProps = ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & { side?: 'center' | 'end'; size?: 'sm' | 'md' | 'lg'; footer?: ReactNode; title: ReactNode; description?: ReactNode };

/** Dialog when side="center" (default), Sheet when side="end" (slides in from the reading end: right in LTR, left in RTL). */
export const DialogContent = forwardRef<ElementRef<typeof DialogPrimitive.Content>, ContentProps>(({ className, side = 'center', size = 'md', footer, title, description, children, ...props }, ref) => {
  const { t } = useI18n();
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="sc-overlay" />
      <DialogPrimitive.Content ref={ref} className={cx(side === 'end' ? 'sc-sheet' : 'sc-dialog', `sc-${size}`, className)} {...props}>
        <header className="ov-h">
          <div><DialogTitle>{title}</DialogTitle>{description && <DialogDescription>{description}</DialogDescription>}</div>
          <DialogPrimitive.Close className="iconbtn iconbtn-md iconbtn-ghost ov-close" aria-label={t('common.close')}><X size={18} aria-hidden /></DialogPrimitive.Close>
        </header>
        <div className="ov-b">{children}</div>
        {footer && <footer className="ov-f">{footer}</footer>}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
});
DialogContent.displayName = 'DialogContent';
export const Sheet = Dialog;
export const SheetContent = forwardRef<ElementRef<typeof DialogPrimitive.Content>, Omit<ContentProps, 'side'>>((p, ref) => <DialogContent ref={ref} side="end" {...p} />);
SheetContent.displayName = 'SheetContent';
