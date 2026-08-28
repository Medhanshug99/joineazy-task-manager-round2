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

const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export default function RegisterPage() {
  const [fields, setFields] = useState({ name: '', email: '', password: '' });
  const [role, setRole] = useState('student');
  const [touched, setTouched] = useState({});
  const [globalError, setGlobalError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
    : touched.password && fields.password.length < 6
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

  // Shared inline error message renderer
  const ErrorMsg = ({ id, msg }) => msg ? (
    <span id={id} className="field-error" style={{
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '0.6875rem',
      color: 'var(--accent-pending)',
      marginTop: '2px',
    }}>{msg}</span>
  ) : null;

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
        <h1 className="page-title" style={{ fontSize: '1.625rem', textAlign: 'center' }}>Register</h1>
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

          {/* Name */}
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
              aria-invalid={!!emailError}
              aria-describedby={emailError ? 'email-error' : undefined}
            />
            <ErrorMsg id="email-error" msg={emailError} />
          </div>

          {/* Password */}
          <div className="field">
            <label className="field-label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className={`field-input${passwordError ? ' error' : ''}`}
              value={fields.password}
              autoComplete="new-password"
              onChange={e => set('password', e.target.value)}
              onBlur={() => touch('password')}
              aria-invalid={!!passwordError}
              aria-describedby={passwordError ? 'password-error' : undefined}
            />
            <ErrorMsg id="password-error" msg={passwordError} />
            {!passwordError && fields.password && fields.password.length < 6 && (
              <span className="meta" style={{ marginTop: '2px' }}>
                Must be at least 6 characters
              </span>
            )}
          </div>

          <div className="field" style={{ marginTop: '8px' }}>
            <label className="field-label">Account Role</label>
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
