import { cn } from '../../../lib/cn.js';

export function AdminPageHeader({ eyebrow = 'Operations', title, description, actions, className }) {
  return (
    <div className={cn('mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between', className)}>
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-admin-subtle">{eyebrow}</p>
        ) : null}
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-admin-text sm:text-[2rem]">{title}</h1>
        {description ? <p className="mt-2 max-w-3xl text-sm leading-6 text-admin-subtle">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export default AdminPageHeader;
