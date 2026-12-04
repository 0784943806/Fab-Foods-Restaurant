import { cn } from '../../../lib/cn.js';

export function AdminTableWrap({ className, children }) {
  return <div className={cn('overflow-x-auto rounded-xl border border-admin-border bg-white', className)}>{children}</div>;
}

export function AdminTable({ className, children }) {
  return <table className={cn('w-full min-w-[640px] text-left text-sm', className)}>{children}</table>;
}

export function AdminTh({ className, children }) {
  return <th className={cn('px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-admin-subtle', className)}>{children}</th>;
}

export function AdminTd({ className, children }) {
  return <td className={cn('px-4 py-3 align-top text-admin-text', className)}>{children}</td>;
}

export function AdminThead({ children }) {
  return <thead className="bg-admin-muted/60">{children}</thead>;
}

export function AdminTbody({ children }) {
  return <tbody className="divide-y divide-admin-border">{children}</tbody>;
}
