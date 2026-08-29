import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

/* ─────────────────────────────────────────────
   Admin view — oversight of all groups
   ───────────────────────────────────────────── */
function AdminGroupsView() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedGroupId, setExpandedGroupId] = useState(null);
  const [groupDetails, setGroupDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [memberError, setMemberError] = useState('');
  const [memberSaving, setMemberSaving] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const res = await api.get('/groups/all');
      setGroups(res.data.groups || []);
    } catch (err) {
      console.error('AdminGroupsView fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExpand = async (groupId) => {
    if (expandedGroupId === groupId) {
      setExpandedGroupId(null);
      setGroupDetails(null);
      setEditingName(false);
      return;
    }
    setExpandedGroupId(groupId);
    setDetailsLoading(true);
    setEditingName(false);
    setMemberError('');
    setNewMemberEmail('');
    try {
      const res = await api.get(`/groups/${groupId}`);
      setGroupDetails(res.data);
      setEditName(res.data.group.name);
    } catch (err) {
      console.error('Error fetching group details:', err);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newMemberEmail.trim()) return;
    setMemberError('');
    setMemberSaving(true);
    try {
      const res = await api.post(`/groups/${expandedGroupId}/members`, { email: newMemberEmail });
      setGroupDetails({ ...groupDetails, members: res.data.members });
      setNewMemberEmail('');
      // refresh counts
      fetchGroups();
    } catch (err) {
      setMemberError(err.response?.data?.message || 'Failed to add member');
    } finally {
      setMemberSaving(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!confirm('Remove this member from the group?')) return;
    try {
      const res = await api.delete(`/groups/${expandedGroupId}/members/${memberId}`);
      setGroupDetails({ ...groupDetails, members: res.data.members });
      fetchGroups();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove member');
    }
  };

  const handleSetLeader = async (memberId) => {
    try {
      const res = await api.put(`/groups/${expandedGroupId}/leader/${memberId}`);
      setGroupDetails({ ...groupDetails, members: res.data.members });
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to set leader');
    }
  };

  const handleSaveName = async () => {
    if (!editName.trim()) return;
    try {
      const res = await api.put(`/groups/${expandedGroupId}`, { name: editName.trim() });
      setGroupDetails({ ...groupDetails, group: res.data.group });
      setEditingName(false);
      fetchGroups();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to rename group');
    }
  };

  const handleDeleteGroup = async () => {
    if (!confirm('Delete this group permanently? This will also remove all members and submissions.')) return;
    try {
      await api.delete(`/groups/${expandedGroupId}`);
      setExpandedGroupId(null);
      setGroupDetails(null);
      fetchGroups();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete group');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">All Groups</h1>
        <p className="page-subtitle">System-wide group overview — admins can rename, delete, and manage members.</p>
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
                        {expandedGroupId === g.id ? 'Close' : 'Manage'}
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
                            {/* Group name editing + actions */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '12px' }}>
                              {editingName ? (
                                <div style={{ display: 'flex', gap: '8px', flex: 1 }}>
                                  <input
                                    className="field-input"
                                    value={editName}
                                    onChange={e => setEditName(e.target.value)}
                                    style={{ flex: 1, maxWidth: '320px' }}
                                    autoFocus
                                  />
                                  <button className="btn btn-primary" onClick={handleSaveName}>Save</button>
                                  <button className="btn btn-ghost" onClick={() => { setEditingName(false); setEditName(groupDetails.group.name); }}>Cancel</button>
                                </div>
                              ) : (
                                <h4 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  {groupDetails.group.name}
                                  <button className="btn-ghost" style={{ fontSize: '0.75rem', padding: '2px 8px' }} onClick={() => setEditingName(true)}>rename</button>
                                </h4>
                              )}
                              <button
                                className="btn-ghost"
                                style={{ fontSize: '0.75rem', padding: '4px 10px', color: 'var(--accent-pending)' }}
                                onClick={handleDeleteGroup}
                              >
                                Delete group
                              </button>
                            </div>

                            {/* Members table */}
                            {groupDetails.members.length === 0 ? (
                              <div className="meta" style={{ marginBottom: '12px' }}>No members.</div>
                            ) : (
                              <table className="ledger-table" style={{ backgroundColor: 'var(--surface)', marginBottom: '16px' }}>
                                <thead>
                                  <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th className="col-num">Actions</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {groupDetails.members.map(m => (
                                    <tr key={m.id}>
                                      <td>{m.name}</td>
                                      <td>{m.email}</td>
                                      <td>
                                        {m.is_leader
                                          ? <span className="status-tag status-confirmed">[leader]</span>
                                          : <span className="status-tag status-muted">[member]</span>}
                                      </td>
                                      <td className="col-num">
                                        <div style={{ display: 'inline-flex', gap: '4px' }}>
                                          {!m.is_leader && (
                                            <button
                                              className="btn-ghost"
                                              style={{ fontSize: '0.75rem', padding: '2px 8px' }}
                                              onClick={() => handleSetLeader(m.id)}
                                              title="Set as leader"
                                            >
                                              make leader
                                            </button>
                                          )}
                                          <button
                                            className="btn-ghost"
                                            style={{ fontSize: '0.75rem', padding: '2px 8px', color: 'var(--accent-pending)' }}
                                            onClick={() => handleRemoveMember(m.id)}
                                          >
                                            remove
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}

                            {/* Add member form */}
                            <form onSubmit={handleAddMember} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                              <div className="field" style={{ flex: 1, maxWidth: '280px' }}>
                                <input
                                  type="email"
                                  className="field-input"
                                  placeholder="Student email"
                                  value={newMemberEmail}
                                  onChange={e => setNewMemberEmail(e.target.value)}
                                />
                              </div>
                              <button type="submit" className="btn btn-primary" disabled={memberSaving}>
                                {memberSaving ? 'Adding…' : 'Add Member'}
                              </button>
                            </form>
                            {memberError && (
                              <div className="status-tag status-pending" style={{ marginTop: '8px', display: 'block' }}>
                                [error: {memberError}]
                              </div>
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
