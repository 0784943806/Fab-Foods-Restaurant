import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  ScrollText,
  Settings,
  UserPlus,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { can, PERMISSIONS } from '../../lib/permissions.js';
import { cn } from '../../lib/cn.js';
import Drawer from '../ui/Drawer.jsx';
import IconButton from '../ui/IconButton.jsx';

const ADMIN_BRAND_MARK = '/brand/fab-foods-logo-mark.webp';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true, group: 'main' },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList, permission: PERMISSIONS.ORDERS_VIEW, group: 'main' },
  { to: '/admin/reservations', label: 'Reservations', icon: CalendarDays, permission: PERMISSIONS.RESERVATIONS_VIEW, group: 'main' },
  { to: '/admin/catering', label: 'Catering', icon: UtensilsCrossed, permission: PERMISSIONS.EMAILS_VIEW, group: 'main' },
  { to: '/admin/menu-review', label: 'Menu review', icon: ClipboardCheck, permission: PERMISSIONS.MENU_VIEW, group: 'main' },
  { to: '/admin/staff', label: 'Staff', icon: Users, permission: PERMISSIONS.STAFF_VIEW, group: 'manage' },
  { to: '/admin/invitations', label: 'Invitations', icon: UserPlus, permission: PERMISSIONS.STAFF_VIEW, group: 'manage' },
  { to: '/admin/emails', label: 'Email outbox', icon: Mail, permission: PERMISSIONS.EMAILS_VIEW, group: 'manage' },
  { to: '/admin/audit', label: 'Audit log', icon: ScrollText, permission: PERMISSIONS.AUDIT_VIEW, group: 'manage' },
];

const TITLES = {
  '/admin': 'Dashboard',
  '/admin/orders': 'Orders',
  '/admin/reservations': 'Reservations',
  '/admin/menu-review': 'Menu review',
  '/admin/staff': 'Staff',
  '/admin/invitations': 'Administrator invitations',
  '/admin/emails': 'Email outbox',
  '/admin/catering': 'Catering requests',
  '/admin/audit': 'Audit log',
  '/admin/settings': 'Settings',
};

function AdminBrandMark({ className }) {
  return <img src={ADMIN_BRAND_MARK} alt="FAB FOODS" className={className} />;
}

function RailLink({ item, onNavigate, isCollapsed }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      title={item.label}
      aria-label={item.label}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent focus-visible:ring-offset-2',
          isCollapsed ? 'h-11 w-11 items-center justify-center' : 'h-11 w-full gap-2 px-3 py-2',
          isActive ? 'bg-admin-accent text-white shadow-sm' : 'text-admin-subtle hover:bg-admin-muted hover:text-admin-text',
        )
      }
    >
      <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      {!isCollapsed && (
        <span className="whitespace-nowrap text-sm font-medium">{item.label}</span>
      )}
      {isCollapsed && (
        <span className="pointer-events-none absolute left-full ml-3 hidden whitespace-nowrap rounded-lg bg-admin-text px-2.5 py-1.5 text-xs font-medium text-white shadow-lg lg:group-hover:block lg:group-focus-visible:block">
          {item.label}
        </span>
      )}
    </NavLink>
  );
}

function MobileNavLink({ item, onNavigate }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
          isActive ? 'bg-admin-accentSoft text-admin-accentDark' : 'text-admin-subtle hover:bg-admin-muted hover:text-admin-text',
        )
      }
    >
      <item.icon className="h-4 w-4" aria-hidden="true" />
      {item.label}
    </NavLink>
  );
}

export function AdminLayout() {
  const [open, setOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [justClicked, setJustClicked] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const { user, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const title = TITLES[location.pathname] ?? 'Operations';

  const items = useMemo(() => NAV.filter((item) => !item.permission || can(user, item.permission)), [user]);
  const mainItems = items.filter((i) => i.group === 'main');
  const manageItems = items.filter((i) => i.group === 'manage');
  const canSettings = can(user, PERMISSIONS.SETTINGS_VIEW);

  const handleNavigate = () => {
    setIsCollapsed(true);
    setJustClicked(true);
  };

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      addToast({ title: 'Signed out', variant: 'success' });
    } catch (error) {
      addToast({ title: 'Sign-out incomplete', description: error.message, variant: 'error' });
    } finally {
      setLoggingOut(false);
      navigate('/admin/login', { replace: true });
    }
  }

  const accountInitial = (user?.name || user?.email || 'A').trim().charAt(0).toUpperCase();

  return (
    <div className="admin-ui min-h-dvh bg-admin-bg text-admin-text">
      <a href="#admin-main" className="skip-link">Skip to content</a>

      <aside
        className={cn('fixed inset-y-0 left-0 z-40 hidden border-r border-admin-border bg-white lg:flex lg:flex-col transition-all duration-300 ease-in-out', isCollapsed ? 'w-[64px]' : 'w-[210px]')}
        onMouseEnter={() => { if (!justClicked) setIsCollapsed(false); }}
        onMouseLeave={() => { setIsCollapsed(true); setJustClicked(false); }}
      >
        <div className="flex h-16 items-center justify-center border-b border-admin-border px-2">
          <Link to="/admin" aria-label="Admin dashboard" className="inline-flex h-11 w-11 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent">
            <AdminBrandMark className={cn('h-9 w-9 object-contain', !isCollapsed && 'h-10 w-10')} />
          </Link>
        </div>
        <nav aria-label="Admin primary" className="scrollbar-hide flex min-h-0 w-full flex-1 flex-col items-center gap-2 overflow-visible px-3 py-5 [@media(max-height:820px)]:overflow-y-auto">
          {mainItems.map((item) => <RailLink key={item.to} item={item} isCollapsed={isCollapsed} onNavigate={handleNavigate} />)}
          {manageItems.length ? <div className="my-2 h-px w-8 shrink-0 bg-admin-border" aria-hidden="true" /> : null}
          {manageItems.map((item) => <RailLink key={item.to} item={item} isCollapsed={isCollapsed} onNavigate={handleNavigate} />)}
        </nav>
        <div className="flex shrink-0 flex-col items-center gap-2 border-t border-admin-border px-3 py-4">
          <Link
            to="/"
            aria-label="Back to site"
            title="Back to site"
            onClick={handleNavigate}
            className={cn(
              'group relative flex items-center rounded-xl text-admin-subtle transition-colors hover:bg-admin-muted hover:text-admin-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent focus-visible:ring-offset-2',
              isCollapsed ? 'h-11 w-11 justify-center' : 'h-11 w-full gap-2 px-3 py-2',
            )}
          >
            <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
            {!isCollapsed && <span className="whitespace-nowrap text-sm font-medium">Back to site</span>}
            {isCollapsed && (
              <span className="pointer-events-none absolute left-full ml-3 hidden whitespace-nowrap rounded-lg bg-admin-text px-2.5 py-1.5 text-xs font-medium text-white shadow-lg lg:group-hover:block lg:group-focus-visible:block">
                Back to site
              </span>
            )}
          </Link>
          {canSettings ? <RailLink item={{ to: '/admin/settings', label: 'Settings', icon: Settings }} isCollapsed={isCollapsed} onNavigate={handleNavigate} /> : null}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label={loggingOut ? 'Signing out' : 'Log out of the admin dashboard'}
            className="flex w-full flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[11px] font-medium text-admin-subtle transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{loggingOut ? 'Signing out' : 'Logout'}</span>
          </button>
        </div>
      </aside>

      <div className={cn('lg:pl-[64px]', !isCollapsed && 'lg:pl-[210px]')}>
        <div className="px-3 py-3 sm:px-5 sm:py-4 lg:px-6">
          <header className="admin-card flex min-h-16 items-center justify-between gap-3 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden">
                <IconButton label="Open admin menu" onClick={() => setOpen(true)} className="!text-admin-subtle hover:!bg-admin-muted">
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </IconButton>
              </div>
              <Link to="/admin" className="inline-flex lg:hidden" aria-label="Admin dashboard">
                <AdminBrandMark className="h-9 w-9 object-contain" />
              </Link>
              <div className="hidden md:flex items-center text-sm text-admin-subtle">
                <span className="font-medium text-admin-text">{title}</span>
              </div>
            </div>

            <div className="hidden lg:flex items-center gap-2">
              {can(user, PERMISSIONS.ORDERS_VIEW) ? <Link to="/admin/orders" className="rounded-lg px-3 py-2 text-sm font-medium text-admin-subtle hover:bg-admin-muted hover:text-admin-text">Orders</Link> : null}
              {can(user, PERMISSIONS.RESERVATIONS_VIEW) ? <Link to="/admin/reservations" className="rounded-lg px-3 py-2 text-sm font-medium text-admin-subtle hover:bg-admin-muted hover:text-admin-text">Reservations</Link> : null}
              {can(user, PERMISSIONS.MENU_VIEW) ? <Link to="/admin/menu-review" className="rounded-lg px-3 py-2 text-sm font-medium text-admin-subtle hover:bg-admin-muted hover:text-admin-text">Menu</Link> : null}
            </div>

            <div className="flex items-center gap-3 min-w-0">
              <div className="hidden sm:block text-right min-w-0">
                <p className="truncate text-sm font-medium text-admin-text">{user?.name}</p>
                <p className="truncate text-xs text-admin-subtle capitalize">{user?.role}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-admin-accentSoft text-sm font-semibold text-admin-accentDark" aria-hidden="true">
                {accountInitial}
              </div>
            </div>
          </header>
        </div>

        <main id="admin-main" className="px-3 pb-6 sm:px-5 sm:pb-8 lg:px-6">
          <div className="mx-auto max-w-[1600px]">
            <Outlet />
          </div>
        </main>
      </div>

      <Drawer open={open} onClose={() => setOpen(false)} title="Admin menu" side="left" variant="admin">
        <div className="flex h-full flex-col">
          <div className="mb-4 shrink-0 rounded-2xl bg-admin-muted p-4">
            <p className="truncate text-sm font-semibold text-admin-text">{user?.name}</p>
            <p className="truncate text-xs text-admin-subtle">{user?.email}</p>
            <p className="mt-2 text-xs font-medium capitalize text-admin-accentDark">{user?.role}</p>
          </div>
          <nav aria-label="Admin mobile" className="min-h-0 flex-1 space-y-1 overflow-y-auto pb-4">
            {mainItems.map((item) => <MobileNavLink key={item.to} item={item} onNavigate={() => setOpen(false)} />)}
            {manageItems.length ? <div className="my-3 h-px bg-admin-border" /> : null}
            {manageItems.map((item) => <MobileNavLink key={item.to} item={item} onNavigate={() => setOpen(false)} />)}
            {canSettings ? <MobileNavLink item={{ to: '/admin/settings', label: 'Settings', icon: Settings }} onNavigate={() => setOpen(false)} /> : null}
          </nav>
          <div className="shrink-0 space-y-1 border-t border-admin-border pt-4">
            <Link
              to="/"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-admin-subtle hover:bg-admin-muted hover:text-admin-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              Back to site
            </Link>
            <button
              type="button"
              onClick={() => { setOpen(false); handleLogout(); }}
              disabled={loggingOut}
              aria-label={loggingOut ? 'Signing out' : 'Log out'}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              {loggingOut ? 'Signing out...' : 'Logout'}
            </button>
          </div>
        </div>
      </Drawer>
    </div>
  );
}

export default AdminLayout;
