import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, KeyRound } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import BrandLogo from '../../components/layout/BrandLogo.jsx';
import usePageMeta from '../../hooks/usePageMeta.js';
import { getApiErrorMessage } from '../../lib/api.js';
import { invitationAcceptFormSchema } from '../../lib/validation.js';
import { acceptAdminInvitation } from '../../services/publicApi.js';

function readToken(hash) {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  return params.get('invitation') ?? params.get('token') ?? '';
}

export function AcceptInvitation() {
  const location = useLocation();
  const token = useMemo(() => readToken(location.hash), [location.hash]);
  const [accepted, setAccepted] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(invitationAcceptFormSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  usePageMeta({ title: 'Accept administrator invitation' });

  async function onSubmit(values) {
    setSubmitError('');
    if (!token) {
      setSubmitError('This invitation link is invalid. Request a new invitation.');
      return;
    }
    try {
      await acceptAdminInvitation({ token, password: values.password });
      setAccepted(true);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, 'The invitation could not be accepted. Please try again.'));
    }
  }

  return (
    <main className="admin-ui flex min-h-dvh items-center justify-center bg-admin-bg px-4 py-12">
      <div className="admin-card w-full max-w-md p-6 sm:p-8">
        <Link to="/" className="inline-flex rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent" aria-label="FAB FOODS home">
          <BrandLogo compact />
        </Link>

        {accepted ? (
          <div className="mt-8 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-admin-accentSoft text-admin-accent">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </span>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight text-admin-text">Administrator access is ready</h1>
            <p className="mt-2 text-sm leading-6 text-admin-subtle">Your password has been set. Sign in with your email to continue.</p>
            <Button asChild className="mt-6 !h-11 !w-full !rounded-xl !bg-admin-accent !text-white hover:!bg-admin-accentDark !shadow-none">
              <Link to="/admin/login">Go to staff sign in</Link>
            </Button>
          </div>
        ) : (
          <>
            <span className="mt-8 flex h-12 w-12 items-center justify-center rounded-xl bg-admin-accentSoft text-admin-accent">
              <KeyRound className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-admin-text">Set your password</h1>
            <p className="mt-2 text-sm leading-6 text-admin-subtle">
              Choose a password of at least 12 characters with an uppercase letter, a lowercase letter and a number. This link can be used once.
            </p>

            <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="space-y-1.5">
                <label htmlFor="password" className="admin-label">New password <span className="text-red-500">*</span></label>
                <input id="password" type="password" autoComplete="new-password" className="admin-input" {...register('password')} />
                {errors.password?.message ? <p role="alert" className="text-xs font-medium text-red-600">{errors.password.message}</p> : null}
              </div>
              <div className="space-y-1.5">
                <label htmlFor="confirmPassword" className="admin-label">Confirm password <span className="text-red-500">*</span></label>
                <input id="confirmPassword" type="password" autoComplete="new-password" className="admin-input" {...register('confirmPassword')} />
                {errors.confirmPassword?.message ? <p role="alert" className="text-xs font-medium text-red-600">{errors.confirmPassword.message}</p> : null}
              </div>

              {!token ? <p role="alert" className="text-sm text-red-600">This invitation link is invalid. Request a new invitation.</p> : null}
              {submitError ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{submitError}</p> : null}

              <Button type="submit" size="lg" className="!h-11 !w-full !rounded-xl !bg-admin-accent !text-white hover:!bg-admin-accentDark !shadow-none" disabled={!token} loading={isSubmitting}>
                Set password and accept
              </Button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}

export default AcceptInvitation;
