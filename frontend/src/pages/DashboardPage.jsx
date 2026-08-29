import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GroupProgressWidget from '../components/GroupProgressWidget';
import AdminDashboardWidget from '../components/AdminDashboardWidget';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const { user, isAdmin, isStudent } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="page-container">
      <style>{`
        @keyframes dashboardReveal {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .dashboard-block { animation: dashboardReveal 0.4s ease-out both; }
        .dashboard-block:nth-child(1) { animation-delay: 0.00s; }
        .dashboard-block:nth-child(2) { animation-delay: 0.08s; }
        .dashboard-block:nth-child(3) { animation-delay: 0.16s; }
      `}</style>

      <div className="page-header dashboard-block">
        <div>
          <h1 className="page-title">{getGreeting()}, {user?.name?.split(' ')[0] || 'there'}</h1>
          <p className="page-subtitle">
            {isAdmin ? 'Signed in as ' + user?.name + ' · admin' : 'Welcome back to your task ledger.'}
          </p>
        </div>
      </div>

      {/* Quick action cards */}
      <div className="dashboard-block" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1px', background: 'var(--border)', border: '1px solid var(--border)', marginBottom: '32px' }}>
        <button
          className="dashboard-quick-action"
          onClick={() => navigate('/courses')}
          id="quick-action-courses"
        >
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '1.25rem', display: 'block', marginBottom: '6px' }}>📚</span>
          <span style={{ fontFamily: "'Source Serif 4', serif", fontSize: '1rem', fontWeight: 600, display: 'block', marginBottom: '2px' }}>
            {isAdmin ? 'My Courses' : 'Courses'}
          </span>
          <span className="meta">{isAdmin ? 'View your taught courses' : 'Browse and enroll'}</span>
        </button>
        <button
          className="dashboard-quick-action"
          onClick={() => navigate('/assignments')}
          id="quick-action-assignments"
        >
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '1.25rem', display: 'block', marginBottom: '6px' }}>📝</span>
          <span style={{ fontFamily: "'Source Serif 4', serif", fontSize: '1rem', fontWeight: 600, display: 'block', marginBottom: '2px' }}>Assignments</span>
          <span className="meta">{isAdmin ? 'Create and manage' : 'View and submit'}</span>
        </button>
        <button
          className="dashboard-quick-action"
          onClick={() => navigate('/groups')}
          id="quick-action-groups"
        >
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '1.25rem', display: 'block', marginBottom: '6px' }}>👥</span>
          <span style={{ fontFamily: "'Source Serif 4', serif", fontSize: '1rem', fontWeight: 600, display: 'block', marginBottom: '2px' }}>Groups</span>
          <span className="meta">{isAdmin ? 'View all groups' : 'Manage your groups'}</span>
        </button>
      </div>

      {/* Role-specific main widget */}
      <div className="ledger-card dashboard-block" style={{ padding: '24px' }}>
        {isAdmin && (
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '4px' }}>
              <h3 style={{ margin: 0 }}>Assignment Overview</h3>
              <span className="status-tag status-neutral">[admin]</span>
            </div>
            <p className="meta" style={{ marginBottom: '16px' }}>Submission status across all your assignments.</p>
            <AdminDashboardWidget />
          </div>
        )}

        {isStudent && (
          <div>
            <h3 style={{ marginBottom: '4px' }}>Overview</h3>
            <p className="meta" style={{ marginBottom: '16px' }}>Your progress across your primary group.</p>
            <GroupProgressWidget />
          </div>
        )}
      </div>
    </div>
  );
}
