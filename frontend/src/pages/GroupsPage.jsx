import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

/* ─────────────────────────────────────────────
   Admin view — read-only oversight of all groups
   ───────────────────────────────────────────── */
function AdminGroupsView() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedGroupId, setExpandedGroupId] = useState(null);
  const [groupDetails, setGroupDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    api.get('/groups/all')
      .then(res => setGroups(res.data.groups || []))
      .catch(err => console.error('AdminGroupsView fetch error:', err))
      .finally(() => setLoading(false));
  }, []);

  const handleExpand = async (groupId) => {
    if (expandedGroupId === groupId) {
      setExpandedGroupId(null);
      setGroupDetails(null);
      return;
    }
    setExpandedGroupId(groupId);
    setDetailsLoading(true);
    try {
      const res = await api.get(`/groups/${groupId}`);
      setGroupDetails(res.data);
    } catch (err) {
      console.error('Error fetching group details:', err);
    } finally {
      setDetailsLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">All Groups</h1>
        <p className="page-subtitle">System-wide group overview — read only.</p>
      </div>

      <div className="ledger-card">
        {loading ? (
          <div className="empty-state">Loading groups...</div>
        ) : groups.length === 0 ? (
          <div className="empty-state">No groups exist in the system yet.</div>
        ) : (
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Group Name</th>
                <th className="col-num">Members</th>
                <th className="col-date">Created</th>
                <th className="col-num">Action</th>
              </tr>
            </thead>
            <tbody>
              {groups.map(g => (
                <React.Fragment key={g.id}>
                  <tr>
                    <td style={{ fontWeight: 500 }}>{g.name}</td>
                    <td className="col-num">{g.member_count}</td>
                    <td className="col-date">{new Date(g.created_at).toLocaleDateString()}</td>
                    <td className="col-num">
                      <button
                        className="btn btn-ghost"
                        onClick={() => handleExpand(g.id)}
                      >
                        {expandedGroupId === g.id ? 'Close' : 'View'}
                      </button>
                    </td>
                  </tr>

                  {expandedGroupId === g.id && (
                    <tr style={{ backgroundColor: 'var(--surface-hover)' }}>
                      <td colSpan="4" style={{ padding: '20px 24px' }}>
                        {detailsLoading ? (
                          <div className="meta">Loading members...</div>
                        ) : groupDetails ? (
                          <div>
                            <h4 style={{ marginBottom: '12px', fontSize: '1rem' }}>
                              Members — {groupDetails.group.name}
                            </h4>
                            {groupDetails.members.length === 0 ? (
                              <div className="meta">No members.</div>
                            ) : (
                              <table className="ledger-table" style={{ backgroundColor: 'var(--surface)' }}>
                                <thead>
                                  <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {groupDetails.members.map(m => (
                                    <tr key={m.id}>
                                      <td>{m.name}</td>
                                      <td>{m.email}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}
                          </div>
                        ) : (
                          <div className="meta text-pending">[failed to load details]</div>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Student view — existing create/manage UI
   ───────────────────────────────────────────── */
function StudentGroupsView() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newGroupName, setNewGroupName] = useState('');
  const [createError, setCreateError] = useState('');

  const [expandedGroupId, setExpandedGroupId] = useState(null);
  const [groupDetails, setGroupDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [memberError, setMemberError] = useState('');

  const fetchGroups = async () => {
    try {
      const res = await api.get('/groups/my-groups');
      setGroups(res.data.groups || []);
    } catch (err) {
      console.error('Error fetching groups:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchGroups(); }, []);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setCreateError('');
    if (!newGroupName.trim()) return;
    try {
      await api.post('/groups', { name: newGroupName });
      setNewGroupName('');
      fetchGroups();
    } catch (err) {
      setCreateError(err.response?.data?.message || 'Failed to create group');
    }
  };

  const handleExpandGroup = async (groupId) => {
    if (expandedGroupId === groupId) {
      setExpandedGroupId(null);
      setGroupDetails(null);
      return;
    }
    setExpandedGroupId(groupId);
    setDetailsLoading(true);
    setMemberError('');
    setNewMemberEmail('');
    try {
      const res = await api.get(`/groups/${groupId}`);
      setGroupDetails(res.data);
    } catch (err) {
      console.error('Error fetching group details:', err);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setMemberError('');
    if (!newMemberEmail.trim()) return;
    try {
      const res = await api.post(`/groups/${expandedGroupId}/members`, { email: newMemberEmail });
      setNewMemberEmail('');
      setGroupDetails({ ...groupDetails, members: res.data.members });
    } catch (err) {
      setMemberError(err.response?.data?.message || 'Failed to add member');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Groups</h1>
        <p className="page-subtitle">Manage your project groups and members.</p>
      </div>

      {/* Create group card */}
      <div className="ledger-card" style={{ marginBottom: '32px' }}>
        <div className="section-header" style={{ padding: '16px 20px 12px' }}>
          <h4 style={{ margin: 0 }}>Create a Group</h4>
        </div>
        <div style={{ padding: '20px' }}>
          <form onSubmit={handleCreateGroup} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
            <div className="field" style={{ flex: 1, maxWidth: '300px' }}>
              <input
                type="text"
                className="field-input"
                placeholder="Group Name"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">Create</button>
            {createError && (
              <span className="status-tag status-pending" style={{ marginTop: '8px' }}>
                [error: {createError}]
              </span>
            )}
          </form>
        </div>
      </div>

      {/* Groups ledger */}
      <div className="ledger-card">
        {loading ? (
          <div className="empty-state">Loading groups...</div>
        ) : groups.length === 0 ? (
          <div className="empty-state">You are not in any groups yet.</div>
        ) : (
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Group Name</th>
                <th className="col-date">Joined</th>
                <th className="col-num">Action</th>
              </tr>
            </thead>
            <tbody>
              {groups.map(g => (
                <React.Fragment key={g.id}>
                  <tr>
                    <td>{g.name}</td>
                    <td className="col-date">{new Date(g.joined_at).toLocaleDateString()}</td>
                    <td className="col-num">
                      <button
                        className="btn btn-ghost"
                        onClick={() => handleExpandGroup(g.id)}
                      >
                        {expandedGroupId === g.id ? 'Close' : 'View'}
                      </button>
                    </td>
                  </tr>

                  {expandedGroupId === g.id && (
                    <tr style={{ backgroundColor: 'var(--surface-hover)' }}>
                      <td colSpan="3" style={{ padding: '20px 24px' }}>
                        {detailsLoading ? (
                          <div className="meta">Loading members...</div>
                        ) : groupDetails ? (
                          <div>
                            <h4 style={{ marginBottom: '12px', fontSize: '1rem' }}>Members</h4>
                            <table className="ledger-table" style={{ backgroundColor: 'var(--surface)', marginBottom: '20px' }}>
                              <thead>
                                <tr>
                                  <th>Name</th>
                                  <th>Email</th>
                                </tr>
                              </thead>
                              <tbody>
                                {groupDetails.members.map(m => (
                                  <tr key={m.id}>
                                    <td>{m.name}</td>
                                    <td>{m.email}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>

                            <form onSubmit={handleAddMember} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                              <div className="field" style={{ flex: 1, maxWidth: '250px' }}>
                                <input
                                  type="email"
                                  className="field-input"
                                  placeholder="Student Email"
                                  value={newMemberEmail}
                                  onChange={(e) => setNewMemberEmail(e.target.value)}
                                />
                              </div>
                              <button type="submit" className="btn btn-primary">Add Member</button>
                              {memberError && (
                                <span className="status-tag status-pending" style={{ marginTop: '8px' }}>
                                  [error: {memberError}]
                                </span>
                              )}
                            </form>
                          </div>
                        ) : (
                          <div className="meta text-pending">[failed to load details]</div>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Exported page — dispatches based on role
   ───────────────────────────────────────────── */
export default function GroupsPage() {
  const { isAdmin } = useAuth();
  return isAdmin ? <AdminGroupsView /> : <StudentGroupsView />;
}
