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

export default function LoginPage() {
  const [fields, setFields] = useState({ email: '', password: '' });
  const [touched, setTouched] = useState({});
  const [globalError, setGlobalError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
    <div style={{ maxWidth: '400px', margin: '64px auto 0' }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .field-input.error { border-color: var(--accent-pending) !important; }
        .field-input.error:focus { border-color: var(--accent-pending); }
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(-4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .field-error { animation: fadeSlideIn 0.15s ease; }
      `}</style>

      <div className="page-header" style={{ borderBottom: 'none', marginBottom: '24px' }}>
        <h1 className="page-title" style={{ fontSize: '1.625rem', textAlign: 'center' }}>Sign in</h1>
      </div>

      <div className="ledger-card" style={{ padding: '24px' }}>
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
            <input
              id="password"
              type="password"
              className={`field-input${passwordError ? ' error' : ''}`}
              value={fields.password}
              autoComplete="current-password"
              onChange={e => set('password', e.target.value)}
              onBlur={() => touch('password')}
              aria-describedby={passwordError ? 'password-error' : undefined}
              aria-invalid={!!passwordError}
            />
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
