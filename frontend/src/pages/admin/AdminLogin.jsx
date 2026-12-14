import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { STAFF_ROLES } from '../../lib/roles.js';
import Button from '../../components/ui/Button.jsx';
import { FullPageSpinner } from '../../components/ui/Spinner.jsx';
import BrandLogo from '../../components/layout/BrandLogo.jsx';

// Files in frontend/public/images/menu are served from /images/menu/...
const DISHES = {
  bowl: '/images/menu/chicken-coconut-soup.webp',
  plate: '/images/menu/avocado-salad.webp',
  drink: '/images/menu/mango-smoothie.webp',
};

const SERIF = { fontFamily: '"Cardo", Georgia, serif' };

const pillInput =
  'admin-input !h-12 !rounded-full !border-[1.5px] !border-admin-accent !bg-transparent !px-5 !text-base !font-semibold sm:!h-[52px] sm:!px-6';

function Leaf({ className }) {
  return (
    <svg viewBox="0 0 64 80" aria-hidden="true" className={`pointer-events-none absolute blur-[1.5px] ${className}`}>
      <path d="M32 2C10 22 6 52 32 78 58 52 54 22 32 2Z" fill="#4f7a34" />
      <path d="M32 10v62" stroke="#3b5f26" strokeWidth="2" />
    </svg>
  );
}

function Dish({ src, alt, className }) {
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={(event) => {
        event.currentTarget.style.display = 'none';
      }}
      className={`absolute rounded-full border-4 border-white/70 bg-admin-accentSoft object-cover shadow-[0_30px_40px_-14px_rgba(120,70,20,0.5)] ${className}`}
    />
  );
}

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
    if (loading) return;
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
    <div
      style={SERIF}
      className="admin-ui flex min-h-[100vh] min-h-[100svh] items-center justify-center overflow-x-hidden bg-admin-bg p-2 text-admin-text sm:p-4 lg:p-5"
    >
      <div className="relative my-auto w-full max-w-[1120px] overflow-hidden rounded-[1.75rem] border border-admin-border bg-white shadow-[0_40px_80px_-30px_rgba(120,80,40,0.3)]">
        <Link
          to="/"
          aria-label="FAB FOODS home"
          className="block w-fit px-5 pt-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent sm:px-8 lg:absolute lg:left-8 lg:top-7 lg:z-10 lg:p-0"
        >
          <BrandLogo />
        </Link>

        <div className="grid lg:grid-cols-2 lg:items-stretch">
          {/* Visual side (desktop) */}
          <div className="relative hidden overflow-hidden lg:block lg:min-h-[560px] xl:min-h-[600px]" aria-hidden="true">
            <div className="absolute inset-y-0 left-[30%] w-[34%] bg-admin-accentSoft" />
            <svg
              className="absolute inset-0 h-full w-full text-admin-faint"
              viewBox="0 0 560 700"
              preserveAspectRatio="xMidYMid slice"
              fill="none"
              stroke="currentColor"
              strokeOpacity=".5"
              strokeWidth="1.5"
            >
              <path d="M40 150 330 30 400 560" />
              <path d="M20 470 300 650" />
              <path d="M400 560 470 130 520 110" />
            </svg>
            <Leaf className="left-[14%] top-[34%] w-12 -rotate-12 xl:w-14" />
            <Leaf className="left-[58%] top-[74%] w-9 rotate-45 opacity-70 xl:w-10" />
            <Dish src={DISHES.bowl} alt="Chicken coconut soup" className="left-[4%] top-[47%] size-48 xl:size-56 2xl:size-64" />
            <Dish src={DISHES.plate} alt="Avocado salad" className="left-[42%] top-[18%] size-40 xl:size-48 2xl:size-56" />
            <Dish src={DISHES.drink} alt="Mango smoothie" className="left-[38%] top-[64%] size-36 xl:size-44 2xl:size-48" />
          </div>

          {/* Form side */}
          <div className="flex min-w-0 flex-col px-5 pb-6 pt-4 sm:px-8 sm:pb-8 lg:px-10 lg:py-7 xl:px-12">
            <nav className="flex items-center justify-end gap-4 sm:gap-8" aria-label="Site">
              <Link
                to="/"
                className="text-base font-bold transition hover:text-admin-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent sm:text-lg"
              >
                Back to site
              </Link>
              <Link
                to="/menu"
                className="rounded-full bg-admin-text px-5 py-2.5 text-base font-bold text-white transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent sm:px-7 sm:py-3 sm:text-lg"
              >
                Our menu
              </Link>
            </nav>

            <div className="my-auto w-full max-w-md py-6 sm:py-8 lg:py-4">
              <h1 className="bg-gradient-to-r from-admin-accentDark to-admin-accent bg-clip-text text-4xl font-bold leading-[1.1] text-transparent sm:text-5xl xl:text-[3.5rem]">
                Staff sign in
              </h1>
              <p className="mt-3 text-xl font-medium sm:text-2xl">Let’s get you back to the kitchen!</p>
              <p className="mt-1 text-base text-admin-subtle sm:text-lg">Use your assigned staff email and password.</p>

              {error ? (
                <div
                  role="alert"
                  className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 sm:text-base"
                >
                  {error}
                </div>
              ) : null}

              <form className="mt-5 space-y-3 sm:mt-6 sm:space-y-4" onSubmit={handleSubmit} noValidate>
                <div className="space-y-1.5">
                  <label htmlFor="admin-email" className="admin-label" style={SERIF}>
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    name="email"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className={pillInput}
                    style={SERIF}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="admin-password" className="admin-label" style={SERIF}>
                    Password <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    name="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className={pillInput}
                    style={SERIF}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  loading={loading}
                  style={SERIF}
                  className="!h-12 !w-full !rounded-full !bg-gradient-to-r !from-admin-accentDark !to-admin-accent !text-lg !font-bold !text-white !shadow-[0_14px_24px_-10px_rgba(200,118,26,0.7)] hover:!brightness-105 sm:!h-[52px] sm:!text-xl"
                >
                  Sign in
                  {loading ? null : <ArrowRight className="h-5 w-5" aria-hidden="true" />}
                </Button>
              </form>

              <p className="mt-4 text-sm leading-snug text-admin-faint sm:mt-5 sm:text-base">
                Staff access only. Contact your administrator if you need an account.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminLogin;
