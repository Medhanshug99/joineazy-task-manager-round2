import React, { useState, useEffect } from 'react';
import api from '../services/api';

export default function GroupProgressWidget() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const [assignRes, groupsRes] = await Promise.all([
          api.get('/assignments'),
          api.get('/groups/my-groups')
        ]);
        
        const assignments = assignRes.data.assignments || [];
        const groups = groupsRes.data.groups || [];

        if (groups.length === 0) {
          setData({ noGroups: true });
          setLoading(false);
          return;
        }

        const firstGroup = groups[0];

        // Filter assignments that target this group
        const groupAssignments = assignments.filter(a => {
          if (a.target_type === 'all') return true;
          if (a.target_type === 'specific' && a.target_groups.includes(firstGroup.id)) return true;
          return false;
        });

        // Fetch submissions for this group
        const subsRes = await api.get(`/submissions/group/${firstGroup.id}`);
        const submissions = subsRes.data.submissions || [];

        // Count confirmed
        let confirmedCount = 0;
        groupAssignments.forEach(a => {
          const isConfirmed = submissions.some(s => s.assignment_id === a.id && s.group_id === firstGroup.id);
          if (isConfirmed) confirmedCount++;
        });

        setData({
          groupName: firstGroup.name,
          confirmed: confirmedCount,
          total: groupAssignments.length
        });

      } catch (err) {
        console.error('Error fetching widget data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProgress();
  }, []);

  if (loading) {
    return <div className="meta">Loading progress...</div>;
  }

  if (data?.noGroups) {
    return <div className="meta text-pending">You are not in any groups yet.</div>;
  }

  const { groupName, confirmed, total } = data;
  const percentage = total === 0 ? 0 : (confirmed / total) * 100;

  return (
    <div style={{ marginTop: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
        <span className="field-label" style={{ color: 'var(--ink)' }}>{groupName} Progress</span>
        <span className="meta">{confirmed} of {total} assignments confirmed</span>
      </div>
      <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--surface-hover)', borderRadius: '2px', overflow: 'hidden' }}>
        <div 
          style={{ 
            height: '100%', 
            width: `${percentage}%`, 
            backgroundColor: 'var(--accent-confirmed)',
            transition: 'width 0.3s ease'
          }} 
        />
      </div>
    </div>
  );
}
