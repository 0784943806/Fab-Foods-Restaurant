import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { can, PERMISSIONS } from '../../lib/permissions.js';
import { formatRwf } from '../../lib/format.js';
import {
  AdminCard,
  AdminCardDescription,
  AdminCardHeader,
  AdminCardTitle,
  AdminEmptyState,
  AdminPageHeader,
  AdminSectionHeader,
  AdminStatCard,
  AdminTable,
  AdminTableWrap,
  AdminTbody,
  AdminTd,
  AdminTh,
  AdminThead,
} from '../../components/admin/ui/index.js';



export function AdminHome() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const canViewStats = can(user, PERMISSIONS.DASHBOARD_STATS_VIEW);

  useEffect(() => {
    let active = true;
    if (!canViewStats) {
      setLoading(false);
      return undefined;
    }
    api
      .get('/admin/dashboard')
      .then(({ data }) => {
        if (active) setStats(data.data);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Dashboard data could not be loaded.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canViewStats]);

  const summary = stats?.summary || {};
  const recent = useMemo(() => stats?.recentActivity || [], [stats]);

  const activeOrders = summary.activeOrders ?? 0;
  const pendingReservations = summary.pendingReservations ?? 0;
  const awaitingReview = summary.menuItemsAwaitingReview ?? 0;
  const ordersToday = summary.ordersToday ?? 0;
  const publishedItems = summary.publishedMenuItems ?? 0;
  const paidRevenue = summary.paidRevenue;

  const quickLinks = [
    { to: '/admin/orders', label: 'Orders', icon: ClipboardList, permission: PERMISSIONS.ORDERS_VIEW, value: activeOrders, hint: 'Active' },
    { to: '/admin/reservations', label: 'Reservations', icon: CalendarDays, permission: PERMISSIONS.RESERVATIONS_VIEW, value: pendingReservations, hint: 'Pending' },
    { to: '/admin/menu-review', label: 'Menu review', icon: ClipboardCheck, permission: PERMISSIONS.MENU_VIEW, value: awaitingReview, hint: 'Awaiting review' },
    { to: '/admin/catering', label: 'Catering', icon: UtensilsCrossed, permission: PERMISSIONS.EMAILS_VIEW, value: null, hint: 'Requests' },
  ].filter((item) => !item.permission || can(user, item.permission));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Operations"
        title="Dashboard"
        description="Overview of orders, reservations, menu review, and recent operational activity."
      />

      {!canViewStats ? (
        <AdminCard>
          <AdminCardTitle>Dashboard access</AdminCardTitle>
          <AdminCardDescription>You have admin access, but dashboard statistics are not available for your role.</AdminCardDescription>
        </AdminCard>
      ) : null}

      {error ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

      {canViewStats ? (
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-3">
            <AdminStatCard label="Active orders" value={loading ? '—' : activeOrders} detail="Orders currently in progress" icon={ClipboardList} tone="accent" />
            <AdminStatCard label="Pending tables" value={loading ? '—' : pendingReservations} detail="Reservations awaiting action" icon={CalendarDays} tone="warning" />
            <AdminStatCard label="Menu awaiting review" value={loading ? '—' : awaitingReview} detail="Items needing verification/review" icon={ClipboardCheck} tone="neutral" />
          </div>

          <div className="space-y-6 xl:col-span-6">
            <AdminCard>
              <AdminSectionHeader
                title="Recent activity"
                description="Latest recorded administrative and operational actions."
                actions={can(user, PERMISSIONS.AUDIT_VIEW) ? <Link to="/admin/audit" className="text-sm font-medium text-admin-accent hover:text-admin-accentDark">View audit log</Link> : null}
              />
              {loading ? (
                <p className="text-sm text-admin-subtle">Loading activity…</p>
              ) : recent.length ? (
                <AdminTableWrap>
                  <AdminTable>
                    <AdminThead>
                      <tr>
                        <AdminTh>Action</AdminTh>
                        <AdminTh>Actor</AdminTh>
                        <AdminTh>When</AdminTh>
                      </tr>
                    </AdminThead>
                    <AdminTbody>
                      {recent.slice(0, 8).map((event) => (
                        <tr key={event.id}>
                          <AdminTd>
                            <p className="font-medium text-admin-text">{event.summary || event.action}</p>
                            <p className="mt-0.5 text-xs text-admin-subtle">{event.action}</p>
                          </AdminTd>
                          <AdminTd className="text-admin-subtle">{event.actorEmail || 'System'}</AdminTd>
                          <AdminTd className="text-admin-subtle">
                            {event.createdAt ? new Date(event.createdAt).toLocaleString() : '—'}
                          </AdminTd>
                        </tr>
                      ))}
                    </AdminTbody>
                  </AdminTable>
                </AdminTableWrap>
              ) : (
                <AdminEmptyState icon={Activity} title="No recent activity" description="Operational actions will appear here as staff use the admin." />
              )}
            </AdminCard>
          </div>

          <div className="space-y-6 xl:col-span-3">
            <AdminCard>
              <AdminCardHeader>
                <div>
                  <AdminCardTitle>Order overview</AdminCardTitle>
                  <AdminCardDescription>Current order snapshot.</AdminCardDescription>
                </div>
                <ShoppingBag className="h-5 w-5 text-admin-faint" aria-hidden="true" />
              </AdminCardHeader>
              <div className="space-y-4">
                <div className="rounded-xl bg-admin-muted/60 p-4">
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-admin-subtle">Orders today</p>
                  <p className="mt-2 text-2xl font-semibold text-admin-text">{loading ? '—' : ordersToday}</p>
                </div>
                <div className="rounded-xl bg-admin-muted/60 p-4">
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-admin-subtle">Paid revenue</p>
                  <p className="mt-2 text-2xl font-semibold text-admin-text">{loading ? '—' : typeof paidRevenue === 'number' ? formatRwf(paidRevenue) : '—'}</p>
                  <p className="mt-1 text-xs text-admin-subtle">Recorded paid order revenue.</p>
                </div>
              </div>
            </AdminCard>

            <AdminCard>
              <AdminCardHeader>
                <div>
                  <AdminCardTitle>Operations summary</AdminCardTitle>
                  <AdminCardDescription>Key areas needing attention.</AdminCardDescription>
                </div>
              </AdminCardHeader>
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-admin-border p-3">
                  <div><p className="text-sm font-medium text-admin-text">Published menu items</p><p className="text-xs text-admin-subtle">Live on public menu</p></div>
                  <span className="text-sm font-semibold text-admin-text">{loading ? '—' : publishedItems}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-admin-border p-3">
                  <div><p className="text-sm font-medium text-admin-text">Reservations pending</p><p className="text-xs text-admin-subtle">Need staff response</p></div>
                  <span className="text-sm font-semibold text-admin-text">{loading ? '—' : pendingReservations}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-admin-border p-3">
                  <div><p className="text-sm font-medium text-admin-text">Menu review queue</p><p className="text-xs text-admin-subtle">Verification required</p></div>
                  <span className="text-sm font-semibold text-admin-text">{loading ? '—' : awaitingReview}</span>
                </div>
              </div>
            </AdminCard>

            <AdminCard>
              <AdminCardTitle>Quick access</AdminCardTitle>
              <AdminCardDescription>Jump to authorized admin areas.</AdminCardDescription>
              <div className="mt-4 space-y-2">
                {quickLinks.map((item) => (
                  <Link key={item.to} to={item.to} className="flex items-center justify-between rounded-xl border border-admin-border px-3 py-2.5 text-sm hover:bg-admin-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent">
                    <span className="flex items-center gap-2 font-medium text-admin-text"><item.icon className="h-4 w-4 text-admin-subtle" aria-hidden="true" />{item.label}</span>
                    <span className="flex items-center gap-2 text-admin-subtle">
                      {item.value !== null ? <span className="text-xs font-medium">{item.value} {item.hint}</span> : <span className="text-xs">{item.hint}</span>}
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </div>
            </AdminCard>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default AdminHome;
