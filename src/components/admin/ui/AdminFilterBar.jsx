import { cn } from '../../../lib/cn.js';

export function AdminFilterBar({ children, className }) {
  return <div className={cn('flex flex-wrap items-end gap-3', className)}>{children}</div>;
}

export default AdminFilterBar;
