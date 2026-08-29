import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/* Inline SVG spinner — matches ledger-mono aesthetic */
function Spinner() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none"
      style={{ animation: 'spin 0.7s linear infinite', flexShrink: 0 }}
      aria-hidden="true">
      <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5"
        strokeDasharray="8 26" strokeLinecap="round" />
    </svg>
  );
}

/* Inline validation helpers */
const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

function EyeIcon({ open }) {
  return open ? (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  ) : (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  );
}

export default function LoginPage() {
  const [fields, setFields] = useState({ email: '', password: '' });
  const [touched, setTouched] = useState({});
  const [globalError, setGlobalError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const set = (k, v) => setFields(prev => ({ ...prev, [k]: v }));
  const touch = (k) => setTouched(prev => ({ ...prev, [k]: true }));

  const emailError = touched.email && !fields.email
    ? 'Email is required'
    : touched.email && !isValidEmail(fields.email)
    ? 'Enter a valid email address'
    : null;

  const passwordError = touched.password && !fields.password
    ? 'Password is required'
    : null;

  const hasErrors = !!emailError || !!passwordError;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    setGlobalError(null);
    if (hasErrors) return;

    setIsSubmitting(true);
    try {
      await login(fields.email, fields.password);
      navigate('/dashboard');
    } catch (err) {
      setGlobalError(err.response?.data?.message || 'Invalid credentials. Check your email and password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .field-input.error { border-color: var(--accent-pending) !important; }
        .field-input.error:focus { border-color: var(--accent-pending); }
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(-4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .field-error { animation: fadeSlideIn 0.15s ease; }
        @keyframes loginReveal {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .login-card { animation: loginReveal 0.4s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .password-toggle {
          position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
          background: none; border: none; cursor: pointer; color: var(--ink-muted);
          display: flex; align-items: center; padding: 2px;
        }
        .password-toggle:hover { color: var(--ink); }
        .login-page { max-width: 400px; margin: 64px auto 0; }
        .login-brand { text-align: center; margin-bottom: 32px; }
        .login-brand-mark { display: inline-flex; align-items: center; gap: 10px; }
        .login-brand-name {
          font-family: 'Source Serif 4', Georgia, serif;
          font-size: 1.625rem; font-weight: 700;
          color: var(--ink); letter-spacing: -0.01em;
        }
        .login-tagline {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 0.6875rem; color: var(--ink-muted);
          letter-spacing: 0.04em; margin-top: 6px;
        }
      `}</style>

      {/* Brand header */}
      <div className="login-brand">
        <div className="login-brand-mark">
          <span className="nav-wordmark-dot" style={{ display: 'inline-block', width: 8, height: 8, backgroundColor: 'var(--accent-confirmed)', borderRadius: 0 }} />
          <span className="login-brand-name">Joineazy</span>
        </div>
        <p className="login-tagline">task manager · group formation · submission tracking</p>
      </div>

      <div className="ledger-card login-card" style={{ padding: '24px' }}>
        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {globalError && (
            <div style={{ marginBottom: '4px', textAlign: 'center' }}>
              <span className="status-tag status-pending">
                [error: {globalError.toLowerCase()}]
              </span>
            </div>
          )}

          {/* Email */}
          <div className="field">
            <label className="field-label" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              className={`field-input${emailError ? ' error' : ''}`}
              value={fields.email}
              autoComplete="email"
              onChange={e => set('email', e.target.value)}
              onBlur={() => touch('email')}
              aria-describedby={emailError ? 'email-error' : undefined}
              aria-invalid={!!emailError}
            />
            {emailError && (
              <span id="email-error" className="field-error" style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: '0.6875rem',
                color: 'var(--accent-pending)',
                marginTop: '2px',
              }}>
                {emailError}
              </span>
            )}
          </div>

          {/* Password */}
          <div className="field">
            <label className="field-label" htmlFor="password">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className={`field-input${passwordError ? ' error' : ''}`}
                value={fields.password}
                autoComplete="current-password"
                onChange={e => set('password', e.target.value)}
                onBlur={() => touch('password')}
                aria-describedby={passwordError ? 'password-error' : undefined}
                aria-invalid={!!passwordError}
                style={{ paddingRight: '36px' }}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(v => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                <EyeIcon open={showPassword} />
              </button>
            </div>
            {passwordError && (
              <span id="password-error" className="field-error" style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: '0.6875rem',
                color: 'var(--accent-pending)',
                marginTop: '2px',
              }}>
                {passwordError}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }}
            disabled={isSubmitting}
          >
            {isSubmitting ? <><Spinner /> Signing in…</> : 'Sign in'}
          </button>
        </form>
      </div>

      <div style={{ textAlign: 'center', marginTop: '24px' }}>
        <span className="meta">Don't have an account? </span>
        <Link to="/register" style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '0.6875rem' }}>
          Register here
        </Link>
      </div>
    </div>
  );
}
