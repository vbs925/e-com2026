'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../hooks/use-auth';
import { ApiClientError } from '../../lib/api';

type AuthStep = 'email' | 'login' | 'register';

function AccountContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/catalog';
  const { user, loading, checkEmail, signIn, signUp, signOut } = useAuth();

  const [step, setStep] = useState<AuthStep>('email');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function handleEmailCheck(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await checkEmail(email);
      setEmail(res.email);
      if (res.exists) {
        setStep('login');
        setInfo('Account found in VOLTIQ. Enter your password to sign in.');
      } else {
        setStep('register');
        setInfo('No account is registered for this email yet. Create your account below to unlock the full catalog.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify email.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      await signIn(email, password);
      router.push(nextPath.startsWith('/') ? nextPath : '/catalog');
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'ACCOUNT_NOT_FOUND') {
        setStep('register');
        setPassword('');
        setInfo('This email is not registered yet. Create your account below.');
      } else {
        setError(err instanceof Error ? err.message : 'Sign in failed.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      await signUp({ email, password, displayName });
      router.push(nextPath.startsWith('/') ? nextPath : '/catalog');
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'CONFLICT') {
        setStep('login');
        setInfo('An account with this email already exists. Enter your password to sign in.');
      } else {
        setError(err instanceof Error ? err.message : 'Could not create account.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="border border-[#141413] bg-[#fcfbf8] p-10 text-center">
        <p className="font-mono text-xs tracking-widest uppercase text-[#d9381e] animate-pulse">
          CHECKING SESSION...
        </p>
      </div>
    );
  }

  if (user) {
    return (
      <div className="border border-[#141413] bg-[#fcfbf8] p-8 sm:p-10 space-y-6 shadow-[6px_6px_0_0_#141413]">
        <div className="space-y-2 pb-5 border-b border-[#141413]/15">
          <p className="section-tracker">AUTHENTICATED — ACTIVE SESSION</p>
          <h1
            className="text-[#141413] font-bold tracking-tight text-2xl sm:text-3xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Welcome, {user.displayName}
            <span className="text-[#d9381e]">.</span>
          </h1>
          <p className="text-sm text-[#57534e] font-mono">{user.email}</p>
        </div>

        <div className="border border-[#1f5c3e] bg-[#f3efe6] p-5 flex items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold tracking-widest uppercase text-[#1f5c3e]">
              FULL CATALOG UNLOCKED
            </p>
            <p className="text-sm text-[#57534e] mt-1">
              All hardware drops, full spec sheets, and checkout access are enabled.
            </p>
          </div>
          <span className="px-3 py-1 bg-[#141413] text-[#f3efe6] font-mono text-xs uppercase tracking-wider shrink-0">
            {user.role}
          </span>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/catalog"
            className="flex-1 text-center py-3.5 px-6 bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] font-semibold text-sm transition-colors"
          >
            Browse Full Catalog →
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="py-3.5 px-6 bg-[#fcfbf8] text-[#141413] border border-[#141413] hover:bg-[#e7e1d4] font-semibold text-sm transition-colors cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-[#141413] bg-[#fcfbf8] p-8 sm:p-10 space-y-6 shadow-[6px_6px_0_0_#141413]">
      <div className="space-y-2.5 pb-5 border-b border-[#141413]/15">
        <p className="section-tracker">
          {step === 'register'
            ? 'VOLTIQ — CREATE ACCOUNT'
            : step === 'login'
              ? 'VOLTIQ — MEMBER SIGN IN'
              : 'VOLTIQ — ACCESS CHECK'}
        </p>
        <h1
          className="text-[#141413] font-bold tracking-tight text-2xl sm:text-3xl"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {step === 'register'
            ? 'Create account'
            : step === 'login'
              ? 'Sign in'
              : 'Continue with email'}
          <span className="text-[#d9381e]">.</span>
        </h1>
        <p className="text-base text-[#57534e] leading-relaxed">
          {step === 'email'
            ? 'Enter your email — we will check if you already have a VOLTIQ account or set up a new one.'
            : step === 'login'
              ? 'Sign in to unlock every product in the VOLTIQ catalog.'
              : 'Register your account to unlock all hardware drops and technical spec sheets.'}
        </p>
      </div>

      {info && (
        <div className="border border-[#1f5c3e] bg-[#f3efe6] px-4 py-3.5 text-sm text-[#141413] leading-relaxed">
          {info}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="border border-[#d9381e] bg-[#d9381e]/10 px-4 py-3.5 text-sm text-[#b82b14] font-mono leading-relaxed"
        >
          {error}
        </div>
      )}

      {/* Step 1: Check email in database */}
      {step === 'email' && (
        <form onSubmit={handleEmailCheck} className="space-y-5">
          <div className="space-y-2">
            <label
              htmlFor="check-email"
              className="block font-mono text-xs font-semibold tracking-widest uppercase text-[#141413]"
            >
              Email Address
            </label>
            <input
              id="check-email"
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@signal.dev"
              className="w-full px-4 py-3.5 bg-[#f3efe6] border border-[#141413] text-[#141413] placeholder:text-[#78716c] text-base outline-none focus:bg-[#fcfbf8] focus:border-[#d9381e] transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] font-semibold text-sm tracking-wide transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Signing in ...' : 'Continue →'}
          </button>
        </form>
      )}

      {/* Step 2A: Existing user sign in */}
      {step === 'login' && (
        <form onSubmit={handleLogin} className="space-y-5">
          <div className="flex items-center justify-between bg-[#e7e1d4] border border-[#141413] px-4 py-3">
            <span className="text-sm text-[#141413] font-mono font-medium truncate">{email}</span>
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setPassword('');
                setError('');
                setInfo('');
              }}
              className="text-xs font-mono font-semibold uppercase text-[#d9381e] hover:underline ml-3 shrink-0 cursor-pointer"
            >
              Change
            </button>
          </div>
          <div className="space-y-2">
            <label
              htmlFor="login-password"
              className="block font-mono text-xs font-semibold tracking-widest uppercase text-[#141413]"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full px-4 py-3.5 bg-[#f3efe6] border border-[#141413] text-[#141413] placeholder:text-[#78716c] text-base outline-none focus:bg-[#fcfbf8] focus:border-[#d9381e] transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] font-semibold text-sm tracking-wide transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Signing in...' : 'Sign in →'}
          </button>
        </form>
      )}

      {/* Step 2B: Unregistered email -> Create account */}
      {step === 'register' && (
        <form onSubmit={handleRegister} className="space-y-5">
          <div className="flex items-center justify-between bg-[#e7e1d4] border border-[#141413] px-4 py-3">
            <span className="text-sm text-[#141413] font-mono font-medium truncate">{email}</span>
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setPassword('');
                setError('');
                setInfo('');
              }}
              className="text-xs font-mono font-semibold uppercase text-[#d9381e] hover:underline ml-3 shrink-0 cursor-pointer"
            >
              Change
            </button>
          </div>
          <div className="space-y-2">
            <label
              htmlFor="register-name"
              className="block font-mono text-xs font-semibold tracking-widest uppercase text-[#141413]"
            >
              Full Name
            </label>
            <input
              id="register-name"
              type="text"
              required
              minLength={2}
              autoFocus
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Alex Rivera"
              className="w-full px-4 py-3.5 bg-[#f3efe6] border border-[#141413] text-[#141413] placeholder:text-[#78716c] text-base outline-none focus:bg-[#fcfbf8] focus:border-[#d9381e] transition-colors"
            />
          </div>
          <div className="space-y-2">
            <label
              htmlFor="register-password"
              className="block font-mono text-xs font-semibold tracking-widest uppercase text-[#141413]"
            >
              Password (min 8 characters)
            </label>
            <input
              id="register-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="w-full px-4 py-3.5 bg-[#f3efe6] border border-[#141413] text-[#141413] placeholder:text-[#78716c] text-base outline-none focus:bg-[#fcfbf8] focus:border-[#d9381e] transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] font-semibold text-sm tracking-wide transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Creating account...' : 'Create account & unlock catalog →'}
          </button>
        </form>
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <section className="py-16 lg:py-24 min-h-[75vh] flex items-center">
      <div className="voltiq-container flex justify-center">
        <div className="w-full max-w-lg">
          <Suspense
            fallback={
              <div className="border border-[#141413] bg-[#fcfbf8] p-10 text-center">
                <p className="font-mono text-sm uppercase text-[#57534e]">Loading...</p>
              </div>
            }
          >
            <AccountContent />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
