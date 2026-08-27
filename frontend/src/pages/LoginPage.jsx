import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to sign in. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '64px auto 0' }}>
      <div className="page-header" style={{ borderBottom: 'none', marginBottom: '24px' }}>
        <h1 className="page-title" style={{ fontSize: '1.625rem', textAlign: 'center' }}>Sign in</h1>
      </div>
      
      <div className="ledger-card" style={{ padding: '24px' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {error && (
            <div style={{ marginBottom: '8px', textAlign: 'center' }}>
              <span className="status-tag status-pending">
                [error: {error.toLowerCase()}]
              </span>
            </div>
          )}

          <div className="field">
            <label className="field-label" htmlFor="email">Email</label>
            <input 
              id="email" 
              type="email" 
              className="field-input" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="password">Password</label>
            <input 
              id="password" 
              type="password" 
              className="field-input" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>

      <div style={{ textAlign: 'center', marginTop: '24px' }}>
        <span className="meta">Don't have an account? </span>
        <Link to="/register" style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: '0.6875rem' }}>
          Register here
        </Link>
      </div>
    </div>
  );
}
