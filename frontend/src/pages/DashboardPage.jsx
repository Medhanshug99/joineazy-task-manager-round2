import React from 'react';
import { useAuth } from '../context/AuthContext';
import GroupProgressWidget from '../components/GroupProgressWidget';
import AdminDashboardWidget from '../components/AdminDashboardWidget';

export default function DashboardPage() {
  const { user, isAdmin, isStudent } = useAuth();

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">
          {isAdmin ? `Signed in as ${user?.name} · admin` : `Welcome back, ${user?.name}`}
        </p>
      </div>

      <div className="ledger-card" style={{ padding: '24px' }}>
        {isAdmin && (
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '4px' }}>
              <h3 style={{ margin: 0 }}>Assignment Overview</h3>
              <span className="status-tag status-neutral">[admin]</span>
            </div>
            <p className="meta">Submission status across all your assignments.</p>
            <AdminDashboardWidget />
          </div>
        )}

        {isStudent && (
          <div>
            <h3 style={{ marginBottom: '4px' }}>Overview</h3>
            <p className="meta">Your progress across your primary group.</p>
            <GroupProgressWidget />
          </div>
        )}
      </div>
    </div>
  );
}
