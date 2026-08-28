import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function CourseCard({ course, onEnroll, enrollingId }) {
  const navigate = useNavigate();
  const enrolled = course.is_enrolled;
  const loading = enrollingId === course.id;

  const handleClick = () => {
    if (enrolled) {
      navigate('/assignments?course_id=' + course.id + '&course_name=' + encodeURIComponent(course.name));
    }
  };

  return (
    <article
      className={`course-card${enrolled ? ' course-card--enrolled' : ''}${enrolled ? ' course-card--clickable' : ''}`}
      onClick={enrolled ? handleClick : undefined}
      aria-label={course.name + (enrolled ? ' — enrolled, click to view assignments' : '')}
      role={enrolled ? 'button' : 'article'}
      tabIndex={enrolled ? 0 : undefined}
      onKeyDown={enrolled ? (e) => e.key === 'Enter' && handleClick() : undefined}
    >
      <div className="course-card__header">
        <div className="course-card__meta">
          <span className="meta" style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '0.6875rem', letterSpacing: '0.05em' }}>
            ID·{String(course.id).padStart(3, '0')}
          </span>
          {enrolled && <span className="status-tag status-confirmed" style={{ marginLeft: 'auto' }}>enrolled</span>}
          {!enrolled && <span className="status-tag status-muted" style={{ marginLeft: 'auto' }}>available</span>}
        </div>
        <h3 className="course-card__title">{course.name}</h3>
      </div>

      <hr className="hairline" style={{ margin: '12px 0' }} />

      <p className="course-card__desc">
        {course.description || 'No description provided.'}
      </p>

      <div className="course-card__footer">
        {course.created_at && (
          <span className="meta">Added {formatDate(course.created_at)}</span>
        )}

        {enrolled ? (
          <button
            className="btn btn-ghost"
            style={{ fontSize: '0.8125rem', padding: '4px 10px' }}
            onClick={(e) => { e.stopPropagation(); handleClick(); }}
          >
            View assignments →
          </button>
        ) : (
          <button
            id={`enroll-btn-${course.id}`}
            className="btn btn-primary"
            style={{ fontSize: '0.8125rem', padding: '4px 12px' }}
            disabled={loading}
            onClick={(e) => { e.stopPropagation(); onEnroll(course.id); }}
          >
            {loading ? 'Enrolling…' : 'Enroll'}
          </button>
        )}
      </div>
    </article>
  );
}

export default function CourseDashboard() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [enrollingId, setEnrollingId] = useState(null);
  const [toast, setToast] = useState(null);
  const [filter, setFilter] = useState('all');

  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/courses/all');
      setCourses(res.data.courses || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load courses.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCourses(); }, [fetchCourses]);

  const handleEnroll = async (courseId) => {
    setEnrollingId(courseId);
    try {
      await api.post('/courses/' + courseId + '/enroll');
      setCourses(prev => prev.map(c => c.id === courseId ? { ...c, is_enrolled: true } : c));
      showToast('Enrolled successfully!', 'confirmed');
    } catch (err) {
      showToast(err.response?.data?.message || 'Enrollment failed.', 'pending');
    } finally {
      setEnrollingId(null);
    }
  };

  const showToast = (msg, type) => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const filteredCourses = courses.filter(c => {
    if (filter === 'enrolled') return c.is_enrolled;
    if (filter === 'available') return !c.is_enrolled;
    return true;
  });

  const enrolledCount = courses.filter(c => c.is_enrolled).length;
  const availableCount = courses.filter(c => !c.is_enrolled).length;

  return (
    <div className="page-container">
      {toast && (
        <div
          style={{
            position: 'fixed', top: '80px', right: '24px', zIndex: 1000,
            background: 'var(--surface)', border: '1px solid var(--border)',
            padding: '10px 16px', boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
            display: 'flex', alignItems: 'center', gap: '8px',
          }}
          role="status"
          aria-live="polite"
        >
          <span className={`status-tag status-${toast.type}`}>{toast.type}</span>
          <span style={{ fontSize: '0.875rem' }}>{toast.msg}</span>
        </div>
      )}

      <div className="page-header">
        <div>
          <h1 className="page-title">Courses</h1>
          <p className="page-subtitle">
            {loading ? 'Loading…' : enrolledCount + ' enrolled · ' + availableCount + ' available'}
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '2px', marginBottom: '24px', borderBottom: '1px solid var(--border)' }}>
        {[
          { key: 'all', label: 'All (' + courses.length + ')' },
          { key: 'enrolled', label: 'Enrolled (' + enrolledCount + ')' },
          { key: 'available', label: 'Available (' + availableCount + ')' },
        ].map(({ key, label }) => (
          <button
            key={key}
            id={'filter-' + key}
            onClick={() => setFilter(key)}
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: '0.75rem',
              letterSpacing: '0.04em',
              padding: '8px 14px',
              borderBottom: filter === key ? '2px solid var(--ink)' : '2px solid transparent',
              color: filter === key ? 'var(--ink)' : 'var(--ink-muted)',
              background: 'none',
              cursor: 'pointer',
              transition: 'color 0.1s, border-color 0.1s',
              marginBottom: '-1px',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="ledger-card" style={{ padding: '20px', textAlign: 'center' }}>
          <p style={{ color: 'var(--accent-pending)', fontFamily: "'IBM Plex Mono', monospace", fontSize: '0.8125rem' }}>
            {error}
          </p>
          <button className="btn btn-ghost" style={{ marginTop: '12px' }} onClick={fetchCourses}>
            Retry
          </button>
        </div>
      )}

      {loading && !error && (
        <div className="course-grid">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="course-card course-card--skeleton" aria-hidden="true">
              <div className="skeleton-line skeleton-line--short" />
              <div className="skeleton-line" />
              <div className="skeleton-line skeleton-line--long" />
            </div>
          ))}
        </div>
      )}

      {!loading && !error && filteredCourses.length === 0 && (
        <div className="ledger-card" style={{ padding: '40px 24px', textAlign: 'center' }}>
          <p style={{ fontFamily: "'Source Serif 4', serif", fontSize: '1.25rem', marginBottom: '8px' }}>
            {filter === 'enrolled' ? 'No enrolled courses yet.' : filter === 'available' ? 'No available courses.' : 'No courses found.'}
          </p>
          <p className="meta">
            {filter === 'enrolled' ? 'Browse available courses and click Enroll to get started.' : 'Check back later for new courses.'}
          </p>
          {filter !== 'all' && (
            <button className="btn btn-ghost" style={{ marginTop: '16px' }} onClick={() => setFilter('all')}>
              View all courses
            </button>
          )}
        </div>
      )}

      {!loading && !error && filteredCourses.length > 0 && (
        <div className="course-grid" id="course-grid">
          {filteredCourses.map(course => (
            <CourseCard
              key={course.id}
              course={course}
              onEnroll={handleEnroll}
              enrollingId={enrollingId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
