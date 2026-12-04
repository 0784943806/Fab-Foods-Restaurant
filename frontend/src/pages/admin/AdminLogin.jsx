import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, LockKeyhole } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { STAFF_ROLES } from '../../lib/roles.js';
import Button from '../../components/ui/Button.jsx';
import { FullPageSpinner } from '../../components/ui/Spinner.jsx';
import BrandLogo from '../../components/layout/BrandLogo.jsx';

export function AdminLogin() {
  const { user, status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (status === 'loading') {
    return (
      <div className="admin-ui min-h-dvh bg-admin-bg">
        <FullPageSpinner label="Checking your session" />
      </div>
    );
  }

  if (status === 'authenticated' && user) {
    return <Navigate to={STAFF_ROLES.includes(user.role) ? '/admin' : '/'} replace />;
  }

  const from = location.state?.from?.pathname;
  const redirectTo = typeof from === 'string' && from.startsWith('/admin') ? from : '/admin';

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate(redirectTo, { replace: true });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-ui grid min-h-dvh bg-admin-bg lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
      <div className="hidden flex-col justify-between border-r border-admin-border bg-white p-10 lg:flex">
        <Link to="/" className="inline-flex w-fit rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent" aria-label="FAB FOODS home">
          <BrandLogo />
        </Link>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-admin-accent">Staff operations</p>
          <h1 className="mt-5 max-w-lg text-4xl font-semibold leading-tight tracking-tight text-admin-text">
            Manage orders, reservations, menu, and daily operations.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-admin-subtle">
            Sign in with your staff account. Staff access is created by an administrator; there is no public sign-up.
          </p>
          <div className="mt-8 grid max-w-md gap-3 text-sm text-admin-subtle">
            <div className="rounded-2xl border border-admin-border bg-admin-muted/50 p-4">Real-time operational overview and order management.</div>
            <div className="rounded-2xl border border-admin-border bg-admin-muted/50 p-4">Role-based access with protected admin actions.</div>
          </div>
        </div>
        <p className="text-xs text-admin-faint">FAB FOODS • Kigali</p>
      </div>

      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" className="inline-flex items-center gap-2 rounded text-sm font-medium text-admin-subtle hover:text-admin-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to site
          </Link>

          <div className="mt-6 admin-card p-6 sm:p-8">
            <div className="lg:hidden mb-6"><BrandLogo compact /></div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-admin-accentSoft text-admin-accent">
              <LockKeyhole className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-2xl font-semibold tracking-tight text-admin-text">Staff sign in</h2>
            <p className="mt-2 text-sm text-admin-subtle">Use your assigned staff email and password.</p>

            {error ? (
              <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </div>
            ) : null}

            <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
              <div className="space-y-1.5">
                <label htmlFor="admin-email" className="admin-label">Email <span className="text-red-500">*</span></label>
                <input
                  id="admin-email"
                  type="email"
                  name="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="admin-input"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="admin-password" className="admin-label">Password <span className="text-red-500">*</span></label>
                <input
                  id="admin-password"
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="admin-input"
                  required
                />
              </div>
              <Button type="submit" className="!h-11 !w-full !rounded-xl !bg-admin-accent !text-white hover:!bg-admin-accentDark !shadow-none" loading={loading}>
                Sign in
                {loading ? null : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              </Button>
            </form>
            <p className="mt-6 text-xs leading-5 text-admin-faint">
              Staff access only. Contact your administrator if you need an account.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminLogin;
