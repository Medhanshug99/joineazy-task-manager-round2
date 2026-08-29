import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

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

const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export default function RegisterPage() {
  const [fields, setFields] = useState({ name: '', email: '', password: '' });
  const [role, setRole] = useState('student');
  const [touched, setTouched] = useState({});
  const [globalError, setGlobalError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const set = (k, v) => setFields(prev => ({ ...prev, [k]: v }));
  const touch = (k) => setTouched(prev => ({ ...prev, [k]: true }));

  const nameError = touched.name && !fields.name.trim()
    ? 'Name is required'
    : null;
  const emailError = touched.email && !fields.email
    ? 'Email is required'
    : touched.email && !isValidEmail(fields.email)
    ? 'Enter a valid email address'
    : null;
  const passwordError = touched.password && !fields.password
    ? 'Password is required'
    : fields.password.length < 6
    ? 'Password must be at least 6 characters'
    : null;

  const hasErrors = !!nameError || !!emailError || !!passwordError;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, email: true, password: true });
    setGlobalError(null);
    if (hasErrors) return;

    setIsSubmitting(true);
    try {
      await register(fields.name, fields.email, fields.password, role);
      navigate('/dashboard');
    } catch (err) {
      setGlobalError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const ErrorMsg = ({ id, msg }) => msg ? (
    <span id={id} className="field-error" style={{
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '0.6875rem',
      color: 'var(--accent-pending)',
      marginTop: '2px',
    }}>{msg}</span>
  ) : null;

  return (
    <div className="register-page">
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
        .register-card { animation: loginReveal 0.4s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .password-toggle {
          position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
          background: none; border: none; cursor: pointer; color: var(--ink-muted);
          display: flex; align-items: center; padding: 2px;
        }
        .password-toggle:hover { color: var(--ink); }
        .register-page { max-width: 400px; margin: 48px auto 0; }
        .register-brand { text-align: center; margin-bottom: 28px; }
        .register-brand-name {
          font-family: 'Source Serif 4', Georgia, serif;
          font-size: 1.625rem; font-weight: 700;
          color: var(--ink); letter-spacing: -0.01em;
        }
        .register-tagline {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 0.6875rem; color: var(--ink-muted);
          letter-spacing: 0.04em; margin-top: 6px;
        }
      `}</style>

      <div className="register-brand">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ display: 'inline-block', width: 8, height: 8, backgroundColor: 'var(--accent-confirmed)', borderRadius: 0 }} />
          <span className="register-brand-name">Joineazy</span>
        </div>
        <p className="register-tagline">create your account to get started</p>
      </div>

      <div className="ledger-card register-card" style={{ padding: '24px' }}>
        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {globalError && (
            <div style={{ marginBottom: '4px', textAlign: 'center' }}>
              <span className="status-tag status-pending">
                [error: {globalError.toLowerCase()}]
              </span>
            </div>
          )}

          <div className="field">
            <label className="field-label" htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              className={`field-input${nameError ? ' error' : ''}`}
              value={fields.name}
              autoComplete="name"
              onChange={e => set('name', e.target.value)}
              onBlur={() => touch('name')}
              aria-invalid={!!nameError}
              aria-describedby={nameError ? 'name-error' : undefined}
            />
            <ErrorMsg id="name-error" msg={nameError} />
          </div>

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
              aria-invalid={!!emailError}
              aria-describedby={emailError ? 'email-error' : undefined}
            />
            <ErrorMsg id="email-error" msg={emailError} />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="password">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className={`field-input${passwordError ? ' error' : ''}`}
                value={fields.password}
                autoComplete="new-password"
                onChange={e => set('password', e.target.value)}
                onBlur={() => touch('password')}
                aria-invalid={!!passwordError}
                aria-describedby={passwordError ? 'password-error' : undefined}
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
            <ErrorMsg id="password-error" msg={passwordError} />
            {!passwordError && fields.password && fields.password.length < 6 && (
              <span className="meta" style={{ marginTop: '2px' }}>
                Must be at least 6 characters
              </span>
            )}
          </div>

          <div className="field" style={{ marginTop: '8px' }}>
            <span className="field-label">Account Role</span>
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                className={`btn ${role === 'student' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setRole('student')}
              >
                Student
              </button>
              <button
                type="button"
                className={`btn ${role === 'admin' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setRole('admin')}
              >
                Admin
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', marginTop: '16px' }}
            disabled={isSubmitting}
          >
            {isSubmitting ? <><Spinner /> Registering…</> : 'Register'}
          </button>
        </form>
      </div>

      <div style={{ textAlign: 'center', margin: '24px 0 64px' }}>
        <span className="meta">Already have an account? </span>
        <Link to="/login" style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '0.6875rem' }}>
          Sign in
        </Link>
      </div>
    </div>
  );
}
