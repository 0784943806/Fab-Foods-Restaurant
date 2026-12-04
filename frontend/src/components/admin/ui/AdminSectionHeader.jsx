import { cn } from '../../../lib/cn.js';

export function AdminSectionHeader({ title, description, actions, className }) {
  return (
    <div className={cn('mb-4 flex flex-wrap items-end justify-between gap-3', className)}>
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-admin-text">{title}</h2>
        {description ? <p className="mt-1 text-sm text-admin-subtle">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export default AdminSectionHeader;
