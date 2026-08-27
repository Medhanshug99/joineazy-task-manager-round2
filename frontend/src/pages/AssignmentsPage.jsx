import React, { useState, useEffect } from 'react';
import api from '../services/api';

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [expandedId, setExpandedId] = useState(null);
  const [confirmState, setConfirmState] = useState({}); // { [assignmentId]: 'idle' | 'confirming' | 'submitting' | 'error' | 'success' }
  const [selectedGroupId, setSelectedGroupId] = useState({}); // { [assignmentId]: groupId }
  const [errorMessage, setErrorMessage] = useState({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [assignRes, groupsRes] = await Promise.all([
          api.get('/assignments'),
          api.get('/groups/my-groups')
        ]);
        
        const fetchedAssignments = assignRes.data.assignments || [];
        const fetchedGroups = groupsRes.data.groups || [];
        
        setAssignments(fetchedAssignments);
        setMyGroups(fetchedGroups);

        // Fetch submissions for all my groups
        const subsPromises = fetchedGroups.map(g => api.get(`/submissions/group/${g.id}`));
        const subsResponses = await Promise.all(subsPromises);
        
        const allSubs = [];
        subsResponses.forEach(res => {
          allSubs.push(...(res.data.submissions || []));
        });
        setSubmissions(allSubs);

      } catch (err) {
        console.error('Error fetching assignments data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getRelevantGroup = (assignment) => {
    if (assignment.target_type === 'specific') {
      const match = myGroups.find(g => assignment.target_groups.includes(g.id));
      return match || myGroups[0];
    } else {
      return myGroups[0];
    }
  };

  const getSubmissionStatus = (assignment) => {
    const relevantGroup = getRelevantGroup(assignment);
    if (!relevantGroup) return null; // Student has no groups

    const sub = submissions.find(s => s.assignment_id === assignment.id && s.group_id === relevantGroup.id);
    return sub;
  };

  const handleExpand = (assignment) => {
    if (expandedId === assignment.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(assignment.id);
    
    // Auto-select the relevant group
    if (!selectedGroupId[assignment.id]) {
      const relevantGroup = getRelevantGroup(assignment);
      if (relevantGroup) {
        setSelectedGroupId(prev => ({ ...prev, [assignment.id]: relevantGroup.id }));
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

    const groupId = selectedGroupId[assignmentId];
    if (!groupId) {
      setErrorMessage(prev => ({ ...prev, [assignmentId]: 'Please select a group.' }));
      setConfirmState(prev => ({ ...prev, [assignmentId]: 'idle' }));
      return;
    }

    try {
      const res = await api.post('/submissions/confirm', { assignment_id: assignmentId, group_id: groupId });
      // Update local submissions state so the UI reflects the change immediately
      setSubmissions(prev => [...prev, res.data.submission]);
      setConfirmState(prev => ({ ...prev, [assignmentId]: 'success' }));
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.submission) {
        // Already confirmed, just update local state
        setSubmissions(prev => [...prev, err.response.data.submission]);
        setConfirmState(prev => ({ ...prev, [assignmentId]: 'success' }));
      } else {
        setErrorMessage(prev => ({ ...prev, [assignmentId]: err.response?.data?.message || 'Failed to confirm submission' }));
        setConfirmState(prev => ({ ...prev, [assignmentId]: 'idle' }));
      }
    }
  };

  const getAvailableGroupsForAssignment = (assignment) => {
    if (assignment.target_type === 'specific') {
      return myGroups.filter(g => assignment.target_groups.includes(g.id));
    }
    return myGroups;
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Assignments</h1>
        <p className="page-subtitle">View and confirm your submissions.</p>
      </div>

      <div className="ledger-card">
        {loading ? (
          <div className="empty-state">Loading assignments...</div>
        ) : assignments.length === 0 ? (
          <div className="empty-state">No assignments available.</div>
        ) : (
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Title</th>
                <th className="col-date">Due Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map(a => {
                const isExpanded = expandedId === a.id;
                const submission = getSubmissionStatus(a);
                const isConfirmed = !!submission;
                const availableGroups = getAvailableGroupsForAssignment(a);
                const currentConfirmState = confirmState[a.id] || 'idle';
                const errorMsg = errorMessage[a.id];

                return (
                  <React.Fragment key={a.id}>
                    <tr 
                      onClick={() => handleExpand(a)} 
                      style={{ cursor: 'pointer', backgroundColor: isExpanded ? 'var(--surface-active)' : 'transparent' }}
                    >
                      <td>{a.title}</td>
                      <td className="col-date">{a.due_date ? new Date(a.due_date).toLocaleDateString() : 'No date'}</td>
                      <td>
                        {isConfirmed ? (
                          <span className="status-tag status-confirmed">[confirmed]</span>
                        ) : (
                          <span className="status-tag status-pending">[not submitted]</span>
                        )}
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr style={{ backgroundColor: 'var(--surface-hover)' }}>
                        <td colSpan="3" style={{ padding: '24px 24px 32px' }}>
                          <h4 style={{ marginBottom: '8px', fontSize: '1.1rem' }}>{a.title}</h4>
                          {a.description && <p style={{ marginBottom: '16px', color: 'var(--ink-muted)' }}>{a.description}</p>}
                          
                          {a.onedrive_link && (
                            <div style={{ marginBottom: '24px' }}>
                              <a href={a.onedrive_link} target="_blank" rel="noopener noreferrer" className="meta" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                View on OneDrive ↗
                              </a>
                            </div>
                          )}

                          <div className="hairline" style={{ margin: '20px 0' }} />

                          {isConfirmed ? (
                            <div>
                              <span className="status-tag status-confirmed" style={{ fontSize: '0.8125rem' }}>[confirmed]</span>
                              <span className="meta" style={{ marginLeft: '12px' }}>
                                Submitted on {new Date(submission.confirmed_at).toLocaleString()}
                              </span>
                            </div>
                          ) : availableGroups.length === 0 ? (
                            <div className="meta text-pending">You are not in any valid group for this assignment.</div>
                          ) : currentConfirmState === 'idle' || currentConfirmState === 'error' ? (
                            <div>
                              <div className="field" style={{ maxWidth: '300px', marginBottom: '16px' }}>
                                <label className="field-label">Confirming for Group:</label>
                                <select 
                                  className="field-input"
                                  value={selectedGroupId[a.id] || ''}
                                  onChange={(e) => setSelectedGroupId(prev => ({ ...prev, [a.id]: e.target.value }))}
                                  disabled={availableGroups.length <= 1}
                                >
                                  {availableGroups.map(g => (
                                    <option key={g.id} value={g.id}>{g.name}</option>
                                  ))}
                                </select>
                              </div>
                              <button className="btn btn-primary" onClick={() => handleStartConfirm(a.id)}>
                                Yes, I have submitted
                              </button>
                              {errorMsg && <div className="status-tag status-pending" style={{ marginTop: '12px', display: 'block' }}>[error: {errorMsg}]</div>}
                            </div>
                          ) : (
                            <div style={{ padding: '16px', border: '1px solid var(--accent-pending)', borderRadius: '2px', backgroundColor: 'var(--surface)' }}>
                              <p style={{ fontWeight: 500, marginBottom: '16px' }}>
                                Confirm submission for {availableGroups.find(g => g.id === parseInt(selectedGroupId[a.id]))?.name || 'this group'}? This cannot be undone.
                              </p>
                              <div style={{ display: 'flex', gap: '12px' }}>
                                <button 
                                  className="btn btn-confirmed" 
                                  onClick={() => handleConfirmSubmit(a.id)}
                                  disabled={currentConfirmState === 'submitting'}
                                >
                                  {currentConfirmState === 'submitting' ? 'Confirming...' : 'Confirm'}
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
