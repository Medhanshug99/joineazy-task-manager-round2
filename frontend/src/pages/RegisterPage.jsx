import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    
    try {
      await register(name, email, password, role);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '64px auto 0' }}>
      <div className="page-header" style={{ borderBottom: 'none', marginBottom: '24px' }}>
        <h1 className="page-title" style={{ fontSize: '1.625rem', textAlign: 'center' }}>Register</h1>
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
            <label className="field-label" htmlFor="name">Full Name</label>
            <input 
              id="name" 
              type="text" 
              className="field-input" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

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
              minLength={6}
            />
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
            {isSubmitting ? 'Registering...' : 'Register'}
          </button>
        </form>
      </div>

      <div style={{ textAlign: 'center', margin: '24px 0 64px' }}>
        <span className="meta">Already have an account? </span>
        <Link to="/login" style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: '0.6875rem' }}>
          Sign in
        </Link>
      </div>
    </div>
  );
}
