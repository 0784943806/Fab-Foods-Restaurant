import EmptyState from '../../ui/EmptyState.jsx';
import { cn } from '../../../lib/cn.js';

export function AdminEmptyState({ className, ...props }) {
  return (
    <EmptyState
      className={cn('!rounded-[20px] !border-admin-border !bg-admin-muted/40', className)}
      {...props}
    />
  );
}

export default AdminEmptyState;
