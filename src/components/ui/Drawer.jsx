import { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { useDialog } from '../../hooks/useDialog.js';
import IconButton from './IconButton.jsx';

export function Drawer({ open, onClose, title, children, side = 'right', variant = 'default' }) {
  const panelRef = useRef(null);
  const titleId = useId();

  useDialog(open, onClose, panelRef);

  if (!open) return null;

  const isAdmin = variant === 'admin';

  return createPortal(
    <div
      className={cn('fixed inset-0 z-[70] backdrop-blur-sm', isAdmin ? 'bg-black/30' : 'bg-cocoa-950/50')}
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className={cn(
          'absolute top-0 flex h-full w-[min(20rem,90vw)] flex-col shadow-lift',
          side === 'left' ? 'left-0 border-r' : 'right-0 border-l',
          isAdmin ? 'border-admin-border bg-white' : 'border-cocoa-900/10 bg-cream-50',
        )}
      >
        <div className={cn('flex items-center justify-between border-b px-5 py-4', isAdmin ? 'border-admin-border' : 'border-cocoa-900/10')}>
          <h2 id={titleId} className={cn('text-lg font-semibold', isAdmin ? 'text-admin-text' : 'font-display text-cocoa-900')}>
            {title}
          </h2>
          <IconButton label={`Close ${title}`} onClick={onClose} size="sm" className={isAdmin ? '!text-admin-subtle hover:!bg-admin-muted' : ''}>
            <X className="h-5 w-5" aria-hidden="true" />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export default Drawer;
