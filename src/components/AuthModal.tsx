import { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, UserPlus, X } from 'lucide-react';
import { loginAccount, loginWithGoogle, registerAccount } from '../lib/api';
import type { AuthUser, InviterPreview } from '../types/account';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              width?: number;
              shape?: 'rectangular' | 'pill';
              text?: 'signin_with' | 'signup_with' | 'continue_with';
            },
          ) => void;
        };
      };
    };
  }
}

export interface AuthModalProps {
  open: boolean;
  configured: boolean;
  googleClientId: string | null;
  pendingInviter: InviterPreview | null;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthModal({
  open,
  configured,
  googleClientId,
  pendingInviter,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      document.body.style.overflow = 'hidden';
      setError(null);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      if (dialog.open) {
        dialog.close();
      }
      setPassword('');
      document.body.style.overflow = '';
      previousFocusRef.current?.focus();
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  // Load Google Identity Services button when googleClientId is configured
  useEffect(() => {
    if (!open || !configured || !googleClientId) return;
    let cancelled = false;

    const mountGoogleButton = () => {
      if (cancelled || !googleBtnRef.current || !window.google?.accounts?.id) return;
      googleBtnRef.current.replaceChildren();
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (resp) => {
          if (!resp.credential) return;
          setSubmitting(true);
          setError(null);
          try {
            const user = await loginWithGoogle(resp.credential);
            onAuthenticated(user);
            onClose();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Google sign-in failed.');
          } finally {
            setSubmitting(false);
          }
        },
      });
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: 320,
      });
    };

    if (window.google?.accounts?.id) {
      mountGoogleButton();
      return () => {
        cancelled = true;
      };
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existing) {
      existing.addEventListener('load', mountGoogleButton);
      return () => {
        cancelled = true;
        existing.removeEventListener('load', mountGoogleButton);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.referrerPolicy = 'strict-origin-when-cross-origin';
    script.addEventListener('load', mountGoogleButton);
    document.head.appendChild(script);

    return () => {
      cancelled = true;
      script.removeEventListener('load', mountGoogleButton);
    };
  }, [open, configured, googleClientId, onAuthenticated, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const user =
        tab === 'register'
          ? await registerAccount({ username, password, displayName })
          : await loginAccount({ username, password });
      setPassword('');
      onAuthenticated(user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="m-auto w-[calc(100%-24px)] max-w-[420px] overflow-visible border-0 bg-transparent p-0 text-[var(--cc-ink)] [&::backdrop]:bg-[oklch(12%_0.015_250/0.55)] [&::backdrop]:backdrop-blur-[2px]"
    >
      <div className="ui-dialog-enter flex max-h-[88dvh] flex-col overflow-hidden rounded-[20px] border border-[var(--cc-border)] bg-[var(--cc-surface)] shadow-[var(--cc-shadow-modal)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--cc-border)] px-5 py-4 sm:px-6">
          <div>
            <h2
              id={titleId}
              className="font-display text-2xl font-medium text-[var(--cc-ink)]"
            >
              {tab === 'login' ? 'Sign in to Concoct' : 'Create your account'}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--cc-ink-secondary)]">
              Add friends, sync your streak, and compare daily Purity scores.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in"
            className="ui-press hit-target-44 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]"
          >
            <X className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          {pendingInviter && (
            <div className="mb-4 flex items-center gap-2.5 rounded-[12px] border border-[var(--cc-primary)]/30 bg-[var(--cc-primary)]/10 px-3.5 py-2.5 text-xs text-[var(--cc-ink)]">
              <UserPlus className="h-4 w-4 shrink-0 text-[var(--cc-primary)]" strokeWidth={1.75} aria-hidden="true" />
              <span>
                <strong>{pendingInviter.displayName}</strong>{' '}
                <span className="font-mono-num text-[var(--cc-ink-secondary)]">
                  (@{pendingInviter.username})
                </span>{' '}
                invited you to be friends. Sign in or create an account to connect.
              </span>
            </div>
          )}

          {!configured && (
            <div className="mb-4 flex items-start gap-2.5 rounded-[12px] border border-[var(--cc-warn)]/40 bg-[var(--cc-warn-bg)] px-3.5 py-2.5 text-xs text-[var(--cc-warn)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>
                Accounts are currently unavailable. Your daily progress and streaks are still saved on this device.
              </span>
            </div>
          )}

          {/* Tab switcher */}
          <div className="mb-4 grid grid-cols-2 rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] p-1">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setPassword('');
                setError(null);
              }}
              className={`ui-press min-h-[36px] rounded-full text-xs font-semibold ${
                tab === 'login'
                  ? 'bg-[var(--cc-surface)] text-[var(--cc-ink)] shadow-xs'
                  : 'text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setPassword('');
                setError(null);
              }}
              className={`ui-press min-h-[36px] rounded-full text-xs font-semibold ${
                tab === 'register'
                  ? 'bg-[var(--cc-surface)] text-[var(--cc-ink)] shadow-xs'
                  : 'text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Google Sign-In button */}
          {configured && googleClientId && (
            <div className="mb-4">
              <div ref={googleBtnRef} className="flex justify-center" />
              <div className="my-4 flex items-center gap-3">
                <span className="h-px flex-1 bg-[var(--cc-border)]" />
                <span className="text-[11px] font-medium text-[var(--cc-muted)]">
                  or with username
                </span>
                <span className="h-px flex-1 bg-[var(--cc-border)]" />
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="auth-username"
                className="mb-1 block text-xs font-medium text-[var(--cc-ink-secondary)]"
              >
                Username
              </label>
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. alchemist_42"
                className="w-full rounded-[12px] border border-[var(--cc-border-strong)] bg-[var(--cc-surface-raised)] px-3.5 py-2.5 text-base text-[var(--cc-ink)] placeholder:text-[var(--cc-muted)] focus:border-[var(--cc-primary)] sm:text-sm"
              />
            </div>

            {tab === 'register' && (
              <div>
                <label
                  htmlFor="auth-display-name"
                  className="mb-1 block text-xs font-medium text-[var(--cc-ink-secondary)]"
                >
                  Display name <span className="text-[var(--cc-muted)]">(optional)</span>
                </label>
                <input
                  id="auth-display-name"
                  type="text"
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="How friends see you"
                  className="w-full rounded-[12px] border border-[var(--cc-border-strong)] bg-[var(--cc-surface-raised)] px-3.5 py-2.5 text-base text-[var(--cc-ink)] placeholder:text-[var(--cc-muted)] focus:border-[var(--cc-primary)] sm:text-sm"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1 block text-xs font-medium text-[var(--cc-ink-secondary)]"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                required
                minLength={tab === 'register' ? 8 : 1}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tab === 'register' ? 'At least 8 characters' : 'Your password'}
                className="w-full rounded-[12px] border border-[var(--cc-border-strong)] bg-[var(--cc-surface-raised)] px-3.5 py-2.5 text-base text-[var(--cc-ink)] placeholder:text-[var(--cc-muted)] focus:border-[var(--cc-primary)] sm:text-sm"
              />
            </div>

            {error && (
              <p role="alert" className="rounded-[10px] bg-[var(--cc-danger-bg)] px-3 py-2 text-xs font-medium text-[var(--cc-danger)]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!configured || submitting}
              className="cc-key-primary mt-1 inline-flex min-h-[46px] w-full items-center justify-center rounded-[10px] px-5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? 'Please wait…'
                : tab === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </dialog>
  );
}
