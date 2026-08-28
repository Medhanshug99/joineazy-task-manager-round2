import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import ProgressBar from '../components/ProgressBar';
import { useAuth } from '../context/AuthContext';

/* ─── helpers ─── */
const fmt = (iso) => (iso ? new Date(iso).toLocaleDateString() : '—');
const fmtTime = (iso) => (iso ? new Date(iso).toLocaleString() : '—');

/* Inline SVG spinner */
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

function Checkmark() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"
      style={{ animation: 'confirmPop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
              color: 'var(--accent-confirmed)', flexShrink: 0 }}
      aria-hidden="true">
      <path d="M3 8.5L6.5 12L13 4" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function StudentAssignmentsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const courseId = searchParams.get('course_id');
  const courseName = searchParams.get('course_name');

  const [assignments, setAssignments] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [expandedId, setExpandedId] = useState(null);
  const [confirmState, setConfirmState] = useState({}); // idle|confirming|submitting|error|success
  const [selectedGroupId, setSelectedGroupId] = useState({});
  const [errorMessage, setErrorMessage] = useState({});

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [assignRes, groupsRes] = await Promise.all([
        api.get('/assignments' + (courseId ? `?course_id=${courseId}` : '')),
        api.get('/groups/my-groups'),
      ]);
      const fetchedAssignments = assignRes.data.assignments || [];
      const fetchedGroups = groupsRes.data.groups || [];

      setAssignments(fetchedAssignments);
      setMyGroups(fetchedGroups);

      // Fetch submissions for each group
      const subsResponses = await Promise.all(
        fetchedGroups.map(g => api.get(`/submissions/group/${g.id}`).catch(() => ({ data: { submissions: [] } })))
      );
      const allSubs = subsResponses.flatMap(r => r.data.submissions || []);

      // Also fetch student-level individual submissions (via assignment details would be N calls; instead we hit each assignment endpoint to learn submission_type, then check group submissions which include individual via API)
      setSubmissions(allSubs);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load assignments.');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const getRelevantGroup = (assignment) => {
    if (assignment.target_type === 'specific' && assignment.target_groups?.length) {
      const match = myGroups.find(g => assignment.target_groups.includes(g.id));
      return match || myGroups[0];
    }
    return myGroups[0];
  };

  const getSubmissionFor = (assignment) => {
    if (assignment.submission_type === 'individual') {
      return submissions.find(s => s.assignment_id === assignment.id && s.student_id === user?.id) || null;
    }
    const group = getRelevantGroup(assignment);
    if (!group) return null;
    return submissions.find(s => s.assignment_id === assignment.id && s.group_id === group.id) || null;
  };

  const handleExpand = (assignment) => {
    if (expandedId === assignment.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(assignment.id);
    if (!selectedGroupId[assignment.id]) {
      const relevant = getRelevantGroup(assignment);
      if (relevant) {
        setSelectedGroupId(prev => ({ ...prev, [assignment.id]: relevant.id }));
      }
    }
  };

  const handleStartConfirm = (assignmentId) => {
    setConfirmState(prev => ({ ...prev, [assignmentId]: 'confirming' }));
  };

  const handleCancelConfirm = (assignmentId) => {
    setConfirmState(prev => ({ ...prev, [assignmentId]: 'idle' }));
  };

  const handleConfirmSubmit = async (assignmentId) => {
    setConfirmState(prev => ({ ...prev, [assignmentId]: 'submitting' }));
    setErrorMessage(prev => ({ ...prev, [assignmentId]: '' }));

    try {
      const payload = { assignment_id: assignmentId };
      if (assignments.find(a => a.id === assignmentId)?.submission_type === 'group') {
        const groupId = selectedGroupId[assignmentId];
        if (!groupId) {
          setErrorMessage(prev => ({ ...prev, [assignmentId]: 'Please select a group.' }));
          setConfirmState(prev => ({ ...prev, [assignmentId]: 'idle' }));
          return;
        }
        payload.group_id = groupId;
      }
      const res = await api.post('/submissions/confirm', payload);
      setSubmissions(prev => {
        const without = prev.filter(s => s.id !== res.data.submission.id);
        return [...without, res.data.submission];
      });
      setConfirmState(prev => ({ ...prev, [assignmentId]: 'success' }));
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.submission) {
        setSubmissions(prev => [...prev, err.response.data.submission]);
        setConfirmState(prev => ({ ...prev, [assignmentId]: 'success' }));
      } else {
        setErrorMessage(prev => ({
          ...prev,
          [assignmentId]: err.response?.data?.message || 'Failed to confirm submission.'
        }));
        setConfirmState(prev => ({ ...prev, [assignmentId]: 'idle' }));
      }
    }
  };

  const getAvailableGroupsForAssignment = (assignment) => {
    if (assignment.target_type === 'specific' && assignment.target_groups?.length) {
      return myGroups.filter(g => assignment.target_groups.includes(g.id));
    }
    return myGroups;
  };

  // Per-assignment memo: is current user the leader of the group they're acting for?
  // Falls back to "any of my groups" so the check works even before a row is expanded.
  const leaderFlags = useMemo(() => {
    const map = {};
    for (const a of assignments) {
      if (a.submission_type !== 'group') continue;
      const gid = selectedGroupId[a.id];
      let g = gid ? myGroups.find(x => x.id === gid) : null;
      if (!g) {
        // No selection yet — use the relevant group
        g = getRelevantGroup(a);
      }
      map[a.id] = !!(g && g.is_leader);
    }
    return map;
  }, [assignments, myGroups, selectedGroupId]);

  // Overall progress: confirmed vs total visible assignments
  const totalAssignments = assignments.length;
  const confirmedCount = assignments.filter(a => {
    if (a.submission_type === 'individual') {
      return submissions.some(s => s.assignment_id === a.id && s.student_id === user?.id && s.status === 'confirmed');
    }
    const g = getRelevantGroup(a);
    return g && submissions.some(s => s.assignment_id === a.id && s.group_id === g.id && s.status === 'confirmed');
  }).length;

  return (
    <div className="page-container">
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      <div className="page-header">
        <div>
          <h1 className="page-title">
            {courseName ? decodeURIComponent(courseName) : 'Assignments'}
          </h1>
          <p className="page-subtitle">
            {loading
              ? 'Loading…'
              : `${confirmedCount} of ${totalAssignments} confirmed` + (courseId ? '' : ' across all courses')}
          </p>
        </div>
      </div>

      {/* Overall progress bar */}
      {!loading && totalAssignments > 0 && (
        <div className="ledger-card" style={{ padding: '20px 24px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '10px' }}>
            <span className="field-label" style={{ color: 'var(--ink)' }}>Your overall progress</span>
            <span className="meta">
              {Math.round((confirmedCount / totalAssignments) * 100)}% complete
            </span>
          </div>
          <ProgressBar confirmed={confirmedCount} total={totalAssignments} showLabels={false} height={8} />
        </div>
      )}

      <div className="ledger-card">
        {loading ? (
          <div className="empty-state">
            <Spinner /> Loading assignments…
          </div>
        ) : error ? (
          <div className="empty-state">
            <span className="status-tag status-pending" style={{ marginBottom: '8px' }}>
              [error: {error.toLowerCase()}]
            </span>
            <button className="btn btn-ghost" onClick={fetchData}>Retry</button>
          </div>
        ) : assignments.length === 0 ? (
          <div className="empty-state">
            No assignments available{ courseId ? ' for this course yet' : '' }.
          </div>
        ) : (
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th className="col-date">Due Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map(a => {
                const isExpanded = expandedId === a.id;
                const submission = getSubmissionFor(a);
                const isConfirmed = !!submission;
                const isIndividual = a.submission_type === 'individual';
                const availableGroups = isIndividual ? [] : getAvailableGroupsForAssignment(a);
                const currentConfirmState = confirmState[a.id] || 'idle';
                const errorMsg = errorMessage[a.id];
                const isLeader = leaderFlags[a.id];
                const selectedGroup = availableGroups.find(g => g.id === parseInt(selectedGroupId[a.id]));

                return (
                  <React.Fragment key={a.id}>
                    <tr
                      onClick={() => handleExpand(a)}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: isExpanded ? 'var(--surface-active)' : 'transparent',
                      }}
                    >
                      <td style={{ fontWeight: 500 }}>{a.title}</td>
                      <td>
                        {isIndividual
                          ? <span className="status-tag status-muted">[individual]</span>
                          : <span className="status-tag status-neutral">[group]</span>}
                      </td>
                      <td className="col-date">{fmt(a.due_date)}</td>
                      <td>
                        {isConfirmed
                          ? <span className="status-tag status-confirmed">[confirmed]</span>
                          : <span className="status-tag status-pending">[pending]</span>}
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr style={{ backgroundColor: 'var(--surface-hover)' }}>
                        <td colSpan="4" style={{ padding: '24px 24px 32px' }}>
                          <h4 style={{ marginBottom: '8px', fontSize: '1.1rem' }}>{a.title}</h4>
                          {a.description && (
                            <p style={{ marginBottom: '16px', color: 'var(--ink-muted)' }}>
                              {a.description}
                            </p>
                          )}

                          {a.onedrive_link && (
                            <div style={{ marginBottom: '16px' }}>
                              <a
                                href={a.onedrive_link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="meta"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              >
                                Open in OneDrive ↗
                              </a>
                            </div>
                          )}

                          <hr className="hairline" style={{ margin: '20px 0' }} />

                          {/* ───── CONFIRMED STATE ───── */}
                          {isConfirmed ? (
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                                <Checkmark />
                                <span className="status-tag status-confirmed" style={{ fontSize: '0.8125rem' }}>
                                  [confirmed]
                                </span>
                                <span className="meta">
                                  Submitted {fmtTime(submission.confirmed_at)}
                                </span>
                              </div>
                              <p className="meta" style={{ marginTop: '4px' }}>
                                {isIndividual
                                  ? 'You submitted this assignment.'
                                  : `Submitted for ${selectedGroup?.name || 'your group'}.`}
                              </p>
                            </div>

                          /* ───── INDIVIDUAL PENDING ───── */
                          ) : isIndividual ? (
                            currentConfirmState === 'idle' || currentConfirmState === 'error' ? (
                              <div>
                                <p style={{ marginBottom: '16px' }}>
                                  Upload your work, then confirm here.
                                </p>
                                <button
                                  className="btn btn-primary"
                                  onClick={() => handleStartConfirm(a.id)}
                                >
                                  Yes, I have submitted
                                </button>
                                {errorMsg && (
                                  <div className="status-tag status-pending" style={{ marginTop: '12px', display: 'block' }}>
                                    [error: {errorMsg}]
                                  </div>
                                )}
                              </div>
                            ) : currentConfirmState === 'confirming' ? (
                              <div style={{ padding: '16px', border: '1px solid var(--accent-pending)', borderRadius: '2px', backgroundColor: 'var(--surface)' }}>
                                <p style={{ fontWeight: 500, marginBottom: '16px' }}>
                                  Confirm individual submission? This cannot be undone.
                                </p>
                                <div style={{ display: 'flex', gap: '12px' }}>
                                  <button
                                    className="btn btn-confirmed"
                                    onClick={() => handleConfirmSubmit(a.id)}
                                    disabled={currentConfirmState === 'submitting'}
                                  >
                                    {currentConfirmState === 'submitting'
                                      ? <><Spinner /> Confirming…</>
                                      : 'Confirm'}
                                  </button>
                                  <button
                                    className="btn btn-ghost"
                                    onClick={() => handleCancelConfirm(a.id)}
                                    disabled={currentConfirmState === 'submitting'}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : null

                          /* ───── GROUP: NO GROUP AVAILABLE ───── */
                          ) : availableGroups.length === 0 ? (
                            <div>
                              <div style={{ padding: '14px 16px', backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '2px' }}>
                                <span className="status-tag status-pending" style={{ marginRight: '8px' }}>
                                  [no group]
                                </span>
                                <span className="meta">
                                  You are not in any group targeted by this assignment.
                                  Ask your professor to add your group, or go to{' '}
                                  <a href="/groups" onClick={(e) => { e.preventDefault(); navigate('/groups'); }}>Groups</a>{' '}
                                  to create or join one.
                                </span>
                              </div>
                            </div>

                          /* ───── GROUP: NON-LEADER ───── */
                          ) : !isLeader ? (
                            <div>
                              <p className="meta" style={{ marginBottom: '12px' }}>
                                Group submission for <strong style={{ color: 'var(--ink)' }}>{selectedGroup?.name || 'your group'}</strong>
                              </p>
                              <div style={{ padding: '14px 16px', backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '2px' }}>
                                <span className="status-tag status-pending" style={{ marginRight: '8px' }}>
                                  [waiting on leader]
                                </span>
                                <span className="meta">
                                  Only the group leader can confirm this submission. Status will update once confirmed.
                                </span>
                              </div>
                            </div>

                          /* ───── GROUP: LEADER FLOW ───── */
                          ) : currentConfirmState === 'idle' || currentConfirmState === 'error' ? (
                            <div>
                              <div className="field" style={{ maxWidth: '300px', marginBottom: '16px' }}>
                                <label className="field-label">Confirming for Group</label>
                                <select
                                  className="field-input"
                                  value={selectedGroupId[a.id] || ''}
                                  onChange={e => setSelectedGroupId(prev => ({ ...prev, [a.id]: e.target.value }))}
                                  disabled={availableGroups.length <= 1}
                                >
                                  {availableGroups.map(g => (
                                    <option key={g.id} value={g.id}>{g.name}{g.is_leader ? ' ★' : ''}</option>
                                  ))}
                                </select>
                              </div>
                              <p className="meta" style={{ marginBottom: '12px' }}>
                                Upload your group's work to OneDrive, then confirm.
                                {a.onedrive_link && (
                                  <> Open the <a href={a.onedrive_link} target="_blank" rel="noopener noreferrer">link</a> first.</>
                                )}
                              </p>
                              <button
                                className="btn btn-primary"
                                onClick={() => handleStartConfirm(a.id)}
                              >
                                Yes, I have submitted
                              </button>
                              {errorMsg && (
                                <div className="status-tag status-pending" style={{ marginTop: '12px', display: 'block' }}>
                                  [error: {errorMsg}]
                                </div>
                              )}
                            </div>
                          ) : (
                            <div style={{ padding: '16px', border: '1px solid var(--accent-pending)', borderRadius: '2px', backgroundColor: 'var(--surface)' }}>
                              <p style={{ fontWeight: 500, marginBottom: '16px' }}>
                                Confirm submission for <strong>{selectedGroup?.name}</strong>? This cannot be undone and will mark the entire group as submitted.
                              </p>
                              <div style={{ display: 'flex', gap: '12px' }}>
                                <button
                                  className="btn btn-confirmed"
                                  onClick={() => handleConfirmSubmit(a.id)}
                                  disabled={currentConfirmState === 'submitting'}
                                >
                                  {currentConfirmState === 'submitting'
                                    ? <><Spinner /> Confirming…</>
                                    : 'Confirm'}
                                </button>
                                <button
                                  className="btn btn-ghost"
                                  onClick={() => handleCancelConfirm(a.id)}
                                  disabled={currentConfirmState === 'submitting'}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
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
