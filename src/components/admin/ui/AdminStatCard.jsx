import { cn } from '../../../lib/cn.js';

const TONES = {
  neutral: 'bg-admin-muted text-admin-subtle',
  accent: 'bg-admin-accentSoft text-admin-accent',
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-700',
};

export function AdminStatCard({ label, value, detail, icon: Icon, tone = 'neutral', className }) {
  return (
    <div className={cn('admin-card p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-admin-subtle">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-admin-text">{value}</p>
          {detail ? <p className="mt-2 text-xs leading-5 text-admin-subtle">{detail}</p> : null}
        </div>
        {Icon ? (
          <span className={cn('inline-flex h-10 w-10 items-center justify-center rounded-xl', TONES[tone] ?? TONES.neutral)}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        ) : null}
      </div>
    </div>
  );
}

export default AdminStatCard;
