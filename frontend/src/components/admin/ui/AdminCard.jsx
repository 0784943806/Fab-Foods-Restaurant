import { cn } from '../../../lib/cn.js';

export function AdminCard({ className, children, ...props }) {
  return (
    <section className={cn('admin-card p-5 sm:p-6', className)} {...props}>
      {children}
    </section>
  );
}

export function AdminCardHeader({ className, children, ...props }) {
  return (
    <div className={cn('mb-5 flex flex-wrap items-start justify-between gap-3', className)} {...props}>
      {children}
    </div>
  );
}

export function AdminCardTitle({ className, children, ...props }) {
  return (
    <h2 className={cn('text-lg font-semibold tracking-tight text-admin-text', className)} {...props}>
      {children}
    </h2>
  );
}

export function AdminCardDescription({ className, children, ...props }) {
  return (
    <p className={cn('mt-1 text-sm text-admin-subtle', className)} {...props}>
      {children}
    </p>
  );
}

export default AdminCard;
