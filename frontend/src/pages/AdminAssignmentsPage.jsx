import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import ProgressBar from '../components/ProgressBar';

/* ─── helpers ─── */
const fmt = (iso) => (iso ? new Date(iso).toLocaleDateString() : '—');
const fmtTime = (iso) => (iso ? new Date(iso).toLocaleString() : '—');
const toInputDate = (iso) => (iso ? iso.slice(0, 10) : '');

/* ─── sub-component: progress expansion ─── */
function ProgressPanel({ assignmentId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all'); // all | pending | confirmed

  useEffect(() => {
    setLoading(true);
    const qs = statusFilter === 'all' ? '' : `?status=${statusFilter}`;
    api.get(`/submissions/assignment/${assignmentId}${qs}`)
      .then(res => setData(res.data))
      .catch(err => console.error('progress fetch error', err))
      .finally(() => setLoading(false));
  }, [assignmentId, statusFilter]);

  if (loading) return <div className="meta" style={{ padding: '20px 24px' }}>Loading progress...</div>;
  if (!data) return <div className="meta text-pending" style={{ padding: '20px 24px' }}>[failed to load progress]</div>;

  const { summary, rows } = data;
  const total = summary.confirmed_count + summary.pending_count;

  return (
    <div style={{ padding: '20px 24px 28px' }}>
      {/* Summary line + filter */}
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '16px', gap: '12px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '16px' }}>
          <span className="field-label" style={{ color: 'var(--ink)' }}>Submission Progress</span>
          <span className="meta">
            {summary.confirmed_count} of {total} confirmed
            {summary.pending_count > 0 && ` · ${summary.pending_count} pending`}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '2px', borderBottom: '1px solid var(--border)' }}>
          {[
            { key: 'all', label: 'All' },
            { key: 'pending', label: 'Pending' },
            { key: 'confirmed', label: 'Confirmed' },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className="meta"
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: '0.6875rem',
                letterSpacing: '0.04em',
                padding: '6px 12px',
                borderBottom: statusFilter === key ? '2px solid var(--ink)' : '2px solid transparent',
                color: statusFilter === key ? 'var(--ink)' : 'var(--ink-muted)',
                background: 'none',
                cursor: 'pointer',
                marginBottom: '-1px',
                textTransform: 'lowercase',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ marginBottom: '16px' }}>
        <ProgressBar
          confirmed={summary.confirmed_count}
          total={total}
          showLabels={false}
          height={6}
        />
      </div>

      {(!rows || rows.length === 0) ? (
        <div className="empty-state" style={{ padding: '24px 0', textAlign: 'left', alignItems: 'flex-start' }}>
          No submissions match this filter.
        </div>
      ) : (
        <table className="ledger-table" style={{ backgroundColor: 'var(--surface)' }}>
          <thead>
            <tr>
              <th>Target</th>
              <th>Type</th>
              <th>Status</th>
              <th>Confirmed By</th>
              <th className="col-date">Confirmed At</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => {
              const isIndividual = r.student_id !== null;
              const isConfirmed = r.status === 'confirmed';
              return (
                <tr key={(r.group_id ?? r.student_id) + (isIndividual ? 's' : 'g')}>
                  <td>{isIndividual ? r.student_name : r.group_name}</td>
                  <td>
                    <span className="status-tag status-muted">
                      [{isIndividual ? 'individual' : 'group'}]
                    </span>
                  </td>
                  <td>
                    {isConfirmed
                      ? <span className="status-tag status-confirmed">[confirmed]</span>
                      : <span className="status-tag status-pending">[pending]</span>}
                  </td>
                  <td style={{ color: r.confirmed_by_name ? 'var(--ink)' : 'var(--ink-muted)' }}>
                    {r.confirmed_by_name || '—'}
                  </td>
                  <td className="col-date">{fmtTime(r.confirmed_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

/* ─── sub-component: create/edit modal ─── */
function AssignmentModal({ mode, initial, allGroups, allCourses, onClose, onSaved }) {
  const isEdit = mode === 'edit';
  const [form, setForm] = useState({
    title: initial?.title || '',
    description: initial?.description || '',
    due_date: toInputDate(initial?.due_date),
    onedrive_link: initial?.onedrive_link || '',
    target_type: initial?.target_type || 'all',
    group_ids: [],
    course_id: initial?.course_id || '',
    submission_type: initial?.submission_type || 'group',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  const toggleGroup = (id) => {
    setForm(prev => {
      const ids = prev.group_ids.includes(id)
        ? prev.group_ids.filter(g => g !== id)
        : [...prev.group_ids, id];
      return { ...prev, group_ids: ids };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) { setError('Title is required.'); return; }
    if (!isEdit && form.submission_type === 'group' && form.target_type === 'specific' && form.group_ids.length === 0) {
      setError('Select at least one group for a specific assignment.');
      return;
    }

    setSaving(true);
    try {
      if (isEdit) {
        const payload = {
          title: form.title,
          description: form.description || null,
          due_date: form.due_date || null,
          onedrive_link: form.onedrive_link || null,
        };
        const res = await api.put(`/assignments/${initial.id}`, payload);
        onSaved(res.data.assignment);
      } else {
        const payload = {
          title: form.title,
          description: form.description || null,
          due_date: form.due_date || null,
          onedrive_link: form.onedrive_link || null,
          course_id: form.course_id || null,
          submission_type: form.submission_type,
          // Individual assignments don't need group targeting at all
          target_type: form.submission_type === 'individual' ? 'all' : form.target_type,
          group_ids: form.submission_type === 'group' && form.target_type === 'specific' ? form.group_ids : [],
        };
        const res = await api.post('/assignments', payload);
        onSaved(res.data.assignment);
      }
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save assignment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    /* Backdrop */
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        backgroundColor: 'rgba(0,0,0,0.35)',
        display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
        paddingTop: '64px',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="ledger-card"
        style={{ width: '100%', maxWidth: '560px', padding: '0', overflow: 'hidden' }}
      >
        {/* Modal header */}
        <div className="section-header" style={{ padding: '16px 24px 14px' }}>
          <h4 style={{ margin: 0 }}>{isEdit ? 'Edit Assignment' : 'New Assignment'}</h4>
          <button className="btn-icon" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Title */}
          <div className="field">
            <label className="field-label" htmlFor="modal-title">Title</label>
            <input
              id="modal-title"
              className="field-input"
              type="text"
              value={form.title}
              onChange={e => set('title', e.target.value)}
              autoFocus
            />
          </div>

          {/* Description */}
          <div className="field">
            <label className="field-label" htmlFor="modal-desc">Description</label>
            <textarea
              id="modal-desc"
              className="field-input"
              rows={3}
              style={{ resize: 'vertical' }}
              value={form.description}
              onChange={e => set('description', e.target.value)}
            />
          </div>

          {/* Due date + OneDrive link (side by side) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="field">
              <label className="field-label" htmlFor="modal-due">Due Date</label>
              <input
                id="modal-due"
                className="field-input"
                type="date"
                value={form.due_date}
                onChange={e => set('due_date', e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="modal-link">OneDrive Link</label>
              <input
                id="modal-link"
                className="field-input"
                type="url"
                placeholder="https://..."
                value={form.onedrive_link}
                onChange={e => set('onedrive_link', e.target.value)}
              />
            </div>
          </div>

          {/* Course selector — only shown for create */}
          {!isEdit && (
            <div className="field">
              <label className="field-label" htmlFor="modal-course">Course</label>
              <select
                id="modal-course"
                className="field-input"
                value={form.course_id}
                onChange={e => set('course_id', e.target.value)}
              >
                <option value="">— No course —</option>
                {allCourses.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Submission type — only shown for create */}
          {!isEdit && (
            <div className="field">
              <span className="field-label">Submission Type</span>
              <div style={{ display: 'flex', gap: '20px', marginTop: '6px' }}>
                {['individual', 'group'].map(opt => (
                  <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="submission_type"
                      value={opt}
                      checked={form.submission_type === opt}
                      onChange={() => set('submission_type', opt)}
                      style={{ accentColor: 'var(--accent-admin)', width: 'auto' }}
                    />
                    <span style={{ fontSize: '0.9rem' }}>
                      {opt === 'individual' ? 'Individual' : 'Group'}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Target type — only shown for create, and only for GROUP submissions */}
          {!isEdit && form.submission_type === 'group' && (
            <div className="field">
              <span className="field-label">Target</span>
              <div style={{ display: 'flex', gap: '20px', marginTop: '6px' }}>
                {['all', 'specific'].map(opt => (
                  <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="target_type"
                      value={opt}
                      checked={form.target_type === opt}
                      onChange={() => set('target_type', opt)}
                      style={{ accentColor: 'var(--accent-admin)', width: 'auto' }}
                    />
                    <span style={{ fontSize: '0.9rem' }}>
                      {opt === 'all' ? 'All Students' : 'Specific Groups'}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Group multi-select — only for group + specific, create mode */}
          {!isEdit && form.submission_type === 'group' && form.target_type === 'specific' && (
            <div className="field">
              <span className="field-label">Select Groups</span>
              <div
                style={{
                  marginTop: '6px',
                  border: '1px solid var(--border)',
                  borderRadius: '2px',
                  maxHeight: '160px',
                  overflowY: 'auto',
                  backgroundColor: 'var(--surface)',
                }}
              >
                {allGroups.length === 0 ? (
                  <div className="meta" style={{ padding: '12px' }}>No groups exist yet.</div>
                ) : allGroups.map(g => (
                  <label
                    key={g.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '10px',
                      padding: '8px 12px',
                      borderBottom: '1px solid var(--border)',
                      cursor: 'pointer',
                      backgroundColor: form.group_ids.includes(g.id) ? 'var(--surface-hover)' : 'transparent',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={form.group_ids.includes(g.id)}
                      onChange={() => toggleGroup(g.id)}
                      style={{ accentColor: 'var(--accent-admin)', width: 'auto', flexShrink: 0 }}
                    />
                    <span style={{ fontSize: '0.875rem' }}>{g.name}</span>
                    <span className="meta" style={{ marginLeft: 'auto' }}>
                      {g.member_count} member{g.member_count !== 1 ? 's' : ''}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="status-tag status-pending" style={{ display: 'block' }}>
              [error: {error}]
            </div>
          )}

          <div style={{ display: 'flex', gap: '10px', paddingTop: '4px' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Assignment'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── main page ─── */
export default function AdminAssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [allGroups, setAllGroups] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [expandedId, setExpandedId] = useState(null);
  const [modalMode, setModalMode] = useState(null); // null | 'create' | 'edit'
  const [editTarget, setEditTarget] = useState(null);

  const fetchAll = useCallback(async () => {
    try {
      const [aRes, gRes, cRes] = await Promise.all([
        api.get('/assignments'),
        api.get('/groups/all'),
        api.get('/courses/my-courses'),
      ]);
      setAssignments(aRes.data.assignments || []);
      setAllGroups(gRes.data.groups || []);
      setAllCourses(cRes.data.courses || []);
    } catch (err) {
      console.error('AdminAssignmentsPage fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleRowExpand = (id) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  const openCreate = () => { setEditTarget(null); setModalMode('create'); };
  const openEdit = (e, a) => { e.stopPropagation(); setEditTarget(a); setModalMode('edit'); };
  const closeModal = () => setModalMode(null);

  const handleSaved = (savedAssignment) => {
    setAssignments(prev => {
      const idx = prev.findIndex(a => a.id === savedAssignment.id);
      if (idx >= 0) {
        // edit: replace in place
        const next = [...prev];
        next[idx] = savedAssignment;
        return next;
      }
      // create: prepend
      return [savedAssignment, ...prev];
    });
  };

  return (
    <div className="page-container">
      {/* Modal */}
      {modalMode && (
        <AssignmentModal
          mode={modalMode}
          initial={editTarget}
          allGroups={allGroups}
          allCourses={allCourses}
          onClose={closeModal}
          onSaved={handleSaved}
        />
      )}

      {/* Page header */}
      <div className="page-header" style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Assignments</h1>
          <p className="page-subtitle">Assignments you have created.</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ New Assignment</button>
      </div>

      <div className="ledger-card">
        {loading ? (
          <div className="empty-state">Loading assignments...</div>
        ) : assignments.length === 0 ? (
          <div className="empty-state">
            No assignments yet.{' '}
            <button
              className="btn btn-ghost"
              style={{ marginTop: '8px' }}
              onClick={openCreate}
            >
              Create your first
            </button>
          </div>
        ) : (
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Target</th>
                <th className="col-date">Due Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map(a => {
                const isExpanded = expandedId === a.id;
                return (
                  <React.Fragment key={a.id}>
                    <tr
                      onClick={() => handleRowExpand(a.id)}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: isExpanded ? 'var(--surface-active)' : 'transparent',
                      }}
                    >
                      <td style={{ fontWeight: 500 }}>{a.title}</td>
                      <td>
                        {a.submission_type === 'individual'
                          ? <span className="status-tag status-muted">[individual]</span>
                          : <span className="status-tag status-neutral">[group]</span>}
                      </td>
                      <td>
                        {a.target_type === 'all'
                          ? <span className="status-tag status-neutral">[all students]</span>
                          : <span className="status-tag status-muted">[specific groups]</span>}
                      </td>
                      <td className="col-date">{fmt(a.due_date)}</td>
                      <td>
                        <button
                          className="btn btn-ghost"
                          style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                          onClick={e => openEdit(e, a)}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr style={{ backgroundColor: 'var(--surface-hover)' }}>
                        <td colSpan={5} style={{ padding: 0 }}>
                          <ProgressPanel assignmentId={a.id} />
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}