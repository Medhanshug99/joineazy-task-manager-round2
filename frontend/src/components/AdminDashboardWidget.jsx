import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function AdminDashboardWidget() {
  const [dashboard, setDashboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/submissions/dashboard')
      .then(res => setDashboard(res.data.dashboard || []))
      .catch(err => console.error('AdminDashboardWidget fetch error:', err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="meta" style={{ marginTop: '16px' }}>Loading dashboard...</div>;
  if (dashboard.length === 0) {
    return (
      <div className="meta text-pending" style={{ marginTop: '16px' }}>
        No assignments created yet.
      </div>
    );
  }

  // Roll up totals
  const totals = dashboard.reduce(
    (acc, row) => ({
      confirmed: acc.confirmed + row.summary.confirmed_count,
      pending: acc.pending + row.summary.pending_count,
      total: acc.total + row.summary.total_groups,
    }),
    { confirmed: 0, pending: 0, total: 0 }
  );

  return (
    <div style={{ marginTop: '16px' }}>
      {/* Stat row */}
      <div
        style={{
          display: 'flex',
          gap: '32px',
          padding: '14px 0',
          borderBottom: '1px solid var(--border)',
          marginBottom: '16px',
        }}
      >
        {[
          { label: 'assignments', value: dashboard.length },
          { label: 'confirmed', value: totals.confirmed },
          { label: 'pending', value: totals.pending },
        ].map(stat => (
          <div key={stat.label}>
            <div
              style={{
                fontFamily: "'IBM Plex Mono', Consolas, monospace",
                fontSize: '1.75rem',
                fontWeight: 600,
                lineHeight: 1,
                color: stat.label === 'confirmed'
                  ? 'var(--accent-confirmed)'
                  : stat.label === 'pending'
                    ? 'var(--accent-pending)'
                    : 'var(--ink)',
              }}
            >
              {stat.value}
            </div>
            <div className="meta" style={{ marginTop: '4px' }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Per-assignment compact table */}
      <table className="ledger-table">
        <thead>
          <tr>
            <th>Assignment</th>
            <th className="col-num">Confirmed</th>
            <th style={{ width: '120px' }}>Progress</th>
          </tr>
        </thead>
        <tbody>
          {dashboard.map(({ assignment, summary }) => {
            const pct = summary.total_groups === 0
              ? 0
              : Math.round((summary.confirmed_count / summary.total_groups) * 100);
            return (
              <tr key={assignment.id}>
                <td>
                  <button
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
                      fontSize: '0.8125rem',
                      color: 'var(--accent-admin)',
                      textDecoration: 'underline',
                      textUnderlineOffset: '2px',
                      textAlign: 'left',
                    }}
                    onClick={() => navigate('/assignments')}
                  >
                    {assignment.title}
                  </button>
                </td>
                <td className="col-num">
                  {summary.confirmed_count}/{summary.total_groups}
                </td>
                <td>
                  {/* Inline progress bar */}
                  <div
                    style={{
                      width: '100%',
                      height: '6px',
                      backgroundColor: 'var(--surface-hover)',
                      borderRadius: '1px',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${pct}%`,
                        backgroundColor: 'var(--accent-confirmed)',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
