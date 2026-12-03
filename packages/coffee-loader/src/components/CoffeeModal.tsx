import { useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CoffeeLoader, type CoffeeLoaderProps } from './CoffeeLoader';
import { normalizeProgress, resolveStatus } from '../hooks/useCoffeeLoader';

export interface CoffeeModalProps extends Omit<CoffeeLoaderProps, 'active' | 'titleId'> {
  /** Show / hide the modal. */
  show: boolean;
  /** Calls onClose automatically once onComplete has fired. Default false. */
  closeOnComplete?: boolean;
  /** Close the modal when the overlay is clicked (only after loading ends). Default false. */
  closeOnOverlayClick?: boolean;
  /** Extra class on the overlay. */
  overlayClassName?: string;
}

const FOCUSABLE =
  'button:not([disabled]), a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * CoffeeModal — the modal SHOWS.
 * Accessible window around CoffeeLoader: translucent blurred overlay, centred dialog,
 * enter/exit transitions (Framer Motion), focus trap, Escape (cancel while loading / close afterwards),
 * body scroll lock and focus restore on close.
 */
export function CoffeeModal({
  show,
  closeOnComplete = false,
  closeOnOverlayClick = false,
  overlayClassName,
  onComplete,
  onClose,
  onCancel,
  status,
  progress,
  autoSuccess = false,
  ...rest
}: CoffeeModalProps) {
  const reduced = useReducedMotion() ?? false;
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  // Same rule as the hook, so Escape / overlay click agree with what the card shows.
  const loading = resolveStatus(status, normalizeProgress(progress), autoSuccess) === 'loading';

  // Latest values for the key handler, so the open/close effect only depends on `show`
  // (otherwise focus would be restored and re-grabbed on every status change).
  const latest = useRef({ loading, onCancel, onClose });
  latest.current = { loading, onCancel, onClose };

  useEffect(() => {
    if (!show || typeof document === 'undefined') return;
    const prev = document.activeElement as HTMLElement | null;
    const raf = requestAnimationFrame(() => dialogRef.current?.focus());

    const onKey = (e: KeyboardEvent) => {
      const { loading: busy, onCancel: cancel, onClose: close } = latest.current;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (busy) cancel?.();
        else close?.();
        return;
      }
      const dialog = dialogRef.current;
      if (e.key !== 'Tab' || !dialog) return;
      const els = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (els.length === 0) {
        e.preventDefault();
        dialog.focus();
        return;
      }
      const first = els[0];
      const last = els[els.length - 1];
      const current = document.activeElement;
      const outside = !dialog.contains(current);
      if (e.shiftKey && (outside || current === first || current === dialog)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (outside || current === last)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [show]);

  const handleComplete = () => {
    onComplete?.();
    if (closeOnComplete) onClose?.();
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="lcl-overlay"
          className={`lcl-overlay ${overlayClassName ?? ''}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.01 : 0.35 }}
          onMouseDown={(e) => {
            if (closeOnOverlayClick && !loading && e.target === e.currentTarget) onClose?.();
          }}
        >
          <motion.div
            ref={dialogRef}
            className="lcl-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            transition={reduced ? { duration: 0.01 } : { type: 'spring', stiffness: 220, damping: 26 }}
          >
            <CoffeeLoader
              {...rest}
              progress={progress}
              status={status}
              autoSuccess={autoSuccess}
              active={show}
              titleId={titleId}
              onComplete={handleComplete}
              onCancel={onCancel}
              onClose={onClose}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
