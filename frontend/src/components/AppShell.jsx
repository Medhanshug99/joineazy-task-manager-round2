import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import { useAuth } from '../context/AuthContext';

/**
 * AppShell — the persistent layout wrapper.
 *
 * Demonstrates the design system in action:
 *
 *   NAV (app-nav):
 *     - Source Serif 4 wordmark with a square green dot (ledger motif)
 *     - Hairline bottom border as only structural separator
 *     - IBM Plex Sans nav links at 13px
 *     - IBM Plex Mono role badge [admin] / [student]
 *     - Sun/moon icon toggle (ThemeToggle) at the far right
 *
 *   CONTENT AREA:
 *     - bg = var(--bg) warm paper
 *     - Children render inside page-container (max-width 1120px, 24px padding)
 */

function NavLink({ href, label, active }) {
  return (
    <Link
      to={href}
      className={`nav-link${active ? ' active' : ''}`}
    >
      {label}
    </Link>
  );
}

function ProfileDropdown({ user, logout }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="nav-profile-dropdown" ref={dropdownRef} style={{ position: 'relative', display: 'inline-block' }}>
      <button 
        className="nav-link" 
        onClick={() => setIsOpen(!isOpen)}
        style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', background: 'none', border: 'none', padding: 0 }}
      >
        <span style={{ fontWeight: 500 }}>{user.name}</span>
        <span className="nav-role-badge">[{user.role}]</span>
      </button>

      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '100%',
          right: 0,
          marginTop: '8px',
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--border)',
          minWidth: '160px',
          zIndex: 100,
          padding: '4px 0'
        }}>
          <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--border)', marginBottom: '4px' }}>
            <div className="meta" style={{ fontSize: '0.75rem' }}>Signed in as</div>
            <div style={{ fontSize: '0.8125rem', color: 'var(--ink)' }}>{user.email}</div>
          </div>
          <button 
            onClick={() => { setIsOpen(false); logout(); }}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: '8px 16px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontFamily: "'IBM Plex Sans', sans-serif",
              fontSize: '0.875rem',
              color: 'var(--ink)'
            }}
            onMouseOver={(e) => e.target.style.backgroundColor = 'var(--surface-hover)'}
            onMouseOut={(e) => e.target.style.backgroundColor = 'transparent'}
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
}

function Nav() {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const activePath = location.pathname;

  return (
    <nav className="app-nav" role="navigation" aria-label="Main navigation">
      {/* Wordmark */}
      <Link to="/" className="nav-wordmark" aria-label="Joineazy home">
        <span className="nav-wordmark-dot" aria-hidden="true" />
        Joineazy
      </Link>

      {/* Vertical rule */}
      <div className="nav-divider" aria-hidden="true" />

      {/* Page links */}
      <div className="nav-links" role="list">
        {isAuthenticated ? (
          <>
            <NavLink href="/dashboard" label="Dashboard" active={activePath === '/dashboard'} />
            {user?.role === 'student' && (
              <>
                <NavLink href="/assignments" label="Assignments" active={activePath === '/assignments'} />
                <NavLink href="/groups" label="Groups" active={activePath === '/groups'} />
              </>
            )}
            {user?.role === 'admin' && (
              <>
                <NavLink href="/assignments" label="Assignments" active={activePath === '/assignments'} />
                <NavLink href="/groups" label="Groups" active={activePath === '/groups'} />
              </>
            )}
          </>
        ) : (
          <>
            <NavLink href="/login" label="Login" active={activePath === '/login'} />
            <NavLink href="/register" label="Register" active={activePath === '/register'} />
          </>
        )}
      </div>

      {/* Right cluster: profile dropdown + theme toggle */}
      <div className="nav-right">
        {isAuthenticated && <ProfileDropdown user={user} logout={logout} />}
        <ThemeToggle />
      </div>
    </nav>
  );
}

/**
 * TypeScaleDemo — rendered only when showTypeDemo prop is true.
 * Exists purely to prove out all type tokens and structural primitives.
 * Remove from production pages; use this as a reference.
 */
function TypeScaleDemo() {
  return (
    <div style={{ padding: '32px 0' }}>
      <div className="page-header">
        <h1 className="page-title">Assignment Record — AY 2025–26</h1>
        <p className="page-subtitle">
          {/* IBM Plex Mono subtitle — date/metadata in monospace */}
          record_book · 4 assignments · last updated 2026-08-23
        </p>
      </div>

      {/* Type scale sample */}
      <section style={{ marginBottom: '32px' }}>
        <div className="section-header" style={{ marginBottom: '24px' }}>
          <h3>Typography Scale</h3>
          <span className="meta">Source Serif 4 · IBM Plex Sans · IBM Plex Mono</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: '24px' }}>
          <div>
            <p className="meta" style={{ marginBottom: '4px' }}>Source Serif 4 — page title (32px / 600)</p>
            <h1 style={{ fontSize: '2rem', lineHeight: '2.5rem' }}>Assignment Submission Ledger</h1>
          </div>
          <hr className="hairline" />
          <div>
            <p className="meta" style={{ marginBottom: '4px' }}>Source Serif 4 — section heading (26px)</p>
            <h2>Study Group Alpha — Q4 Submissions</h2>
          </div>
          <hr className="hairline" />
          <div>
            <p className="meta" style={{ marginBottom: '4px' }}>IBM Plex Sans — body (15px / 1.5rem)</p>
            <p>
              Students confirm their group's submission for each assignment.
              Each entry is recorded with a timestamp and the confirming member's name.
            </p>
          </div>
          <hr className="hairline" />
          <div>
            <p className="meta" style={{ marginBottom: '4px' }}>IBM Plex Mono — data / labels / tags (13px)</p>
            <code style={{ fontSize: '0.8125rem', color: 'var(--ink)' }}>
              due_date: 2026-09-15 · group_id: 003 · confirmed_by: carol@example.com
            </code>
          </div>
        </div>
      </section>

      {/* Bracketed status tags */}
      <section style={{ marginBottom: '32px' }}>
        <div className="section-header" style={{ marginBottom: '24px' }}>
          <h3>Status Tags</h3>
          <span className="meta">monospace, bracketed — not pills</span>
        </div>
        <div style={{ display: 'flex', gap: '20px', paddingTop: '20px', alignItems: 'center' }}>
          <span className="status-tag status-confirmed">confirmed</span>
          <span className="status-tag status-pending">pending</span>
          <span className="status-tag status-admin">admin</span>
          <span className="status-tag status-muted">archived</span>
        </div>
      </section>

      {/* Ledger table */}
      <section style={{ marginBottom: '32px' }}>
        <div className="section-header" style={{ marginBottom: '0' }}>
          <h3>Assignment Progress</h3>
          <span className="meta">2 of 4 groups confirmed</span>
        </div>
        <div className="ledger-card" style={{ marginTop: '16px' }}>
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Group</th>
                <th>Members</th>
                <th>Status</th>
                <th className="col-date">Confirmed at</th>
                <th>Confirmed by</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Study Group Alpha</td>
                <td className="col-num">4</td>
                <td><span className="status-tag status-confirmed">confirmed</span></td>
                <td className="col-date">2026-08-23 14:37</td>
                <td>carol@example.com</td>
              </tr>
              <tr>
                <td>Study Group Beta</td>
                <td className="col-num">3</td>
                <td><span className="status-tag status-pending">pending</span></td>
                <td className="col-date">—</td>
                <td style={{ color: 'var(--ink-muted)' }}>—</td>
              </tr>
              <tr>
                <td>Evening Cohort</td>
                <td className="col-num">5</td>
                <td><span className="status-tag status-confirmed">confirmed</span></td>
                <td className="col-date">2026-08-22 09:12</td>
                <td>dave@example.com</td>
              </tr>
              <tr>
                <td>Weekend Group</td>
                <td className="col-num">2</td>
                <td><span className="status-tag status-pending">pending</span></td>
                <td className="col-date">—</td>
                <td style={{ color: 'var(--ink-muted)' }}>—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Button row */}
      <section style={{ marginBottom: '32px' }}>
        <div className="section-header" style={{ marginBottom: '24px' }}>
          <h3>Button Primitives</h3>
          <span className="meta">no pill corners, no drop shadows</span>
        </div>
        <div style={{ display: 'flex', gap: '10px', paddingTop: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button className="btn btn-primary">Create Assignment</button>
          <button className="btn btn-ghost">Export CSV</button>
          <button className="btn btn-confirmed">Mark Confirmed</button>
        </div>
      </section>
    </div>
  );
}

export default function AppShell({ children, showTypeDemo = false }) {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg)' }}>
      <Nav />
      <main>
        <div className="page-container">
          {showTypeDemo ? <TypeScaleDemo /> : children}
        </div>
      </main>
    </div>
  );
}
