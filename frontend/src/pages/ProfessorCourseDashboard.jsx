import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import ProgressBar from '../components/ProgressBar';

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function AdminCourseCard({ course }) {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate('/assignments?course_id=' + course.id + '&course_name=' + encodeURIComponent(course.name));
  };

  return (
    <article
      className="course-card course-card--admin course-card--clickable"
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
      aria-label={course.name + ' — click to view assignments'}
    >
      <div className="course-card__header">
        <div className="course-card__meta">
          <span className="meta" style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '0.6875rem', letterSpacing: '0.05em' }}>
            ID·{String(course.id).padStart(3, '0')}
          </span>
          <span className="status-tag status-admin" style={{ marginLeft: 'auto' }}>professor</span>
        </div>
        <h3 className="course-card__title">{course.name}</h3>
      </div>

      <hr className="hairline" style={{ margin: '12px 0' }} />

      <p className="course-card__desc">
        {course.description || 'No description provided.'}
      </p>

      <hr className="hairline" style={{ margin: '12px 0' }} />

      {/* Stats row: students, assignments, completion % */}
      <div style={{ display: 'flex', gap: '20px', marginBottom: '14px' }}>
        <div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '1.5rem', fontWeight: '600', color: 'var(--ink)', lineHeight: 1 }}>
            {course.enrolled_count ?? 0}
          </div>
          <div className="meta" style={{ marginTop: '4px' }}>Students</div>
        </div>
        <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: '20px' }}>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '1.5rem', fontWeight: '600', color: 'var(--ink)', lineHeight: 1 }}>
            {course.assignment_count ?? 0}
          </div>
          <div className="meta" style={{ marginTop: '4px' }}>Assignments</div>
        </div>
        <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: '20px' }}>
          <div style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: '1.5rem', fontWeight: '600',
            color: (course.confirmed_submissions || 0) > 0 ? 'var(--accent-confirmed)' : 'var(--ink)',
            lineHeight: 1
          }}>
            {((course.confirmed_submissions || 0) === 0 && (course.total_submissions || 0) === 0)
              ? '—'
              : Math.round(((course.confirmed_submissions || 0) / Math.max(course.total_submissions || 0, 1)) * 100) + '%'}
          </div>
          <div className="meta" style={{ marginTop: '4px' }}>Submissions</div>
        </div>
      </div>

      {/* Submission progress bar */}
      <ProgressBar
        confirmed={course.confirmed_submissions || 0}
        total={course.total_submissions || 0}
        height={6}
      />

      <div className="course-card__footer" style={{ marginTop: '16px' }}>
        {course.created_at && (
          <span className="meta">Created {formatDate(course.created_at)}</span>
        )}
        <button
          className="btn btn-ghost"
          style={{ fontSize: '0.8125rem', padding: '4px 10px' }}
          onClick={(e) => { e.stopPropagation(); handleClick(); }}
        >
          View assignments →
        </button>
      </div>
    </article>
  );
}

export default function ProfessorCourseDashboard() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/courses/admin');
      setCourses(res.data.courses || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load courses.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCourses(); }, [fetchCourses]);

  const totalStudents = courses.reduce((s, c) => s + (c.enrolled_count || 0), 0);
  const totalAssignments = courses.reduce((s, c) => s + (c.assignment_count || 0), 0);
  const totalConfirmed = courses.reduce((s, c) => s + (c.confirmed_submissions || 0), 0);
  const totalSubmissions = courses.reduce((s, c) => s + (c.total_submissions || 0), 0);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Courses</h1>
          <p className="page-subtitle">
            {loading ? 'Loading…' : courses.length + ' courses · ' + totalStudents + ' students enrolled · ' + totalAssignments + ' assignments · ' + totalConfirmed + ' of ' + totalSubmissions + ' submissions confirmed'}
          </p>
        </div>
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
          {[1, 2].map(i => (
            <div key={i} className="course-card course-card--skeleton" aria-hidden="true">
              <div className="skeleton-line skeleton-line--short" />
              <div className="skeleton-line" />
              <div className="skeleton-line skeleton-line--long" />
            </div>
          ))}
        </div>
      )}

      {!loading && !error && courses.length === 0 && (
        <div className="ledger-card" style={{ padding: '40px 24px', textAlign: 'center' }}>
          <p style={{ fontFamily: "'Source Serif 4', serif", fontSize: '1.25rem', marginBottom: '8px' }}>
            No courses found.
          </p>
          <p className="meta">Contact admin to be assigned as professor for courses.</p>
        </div>
      )}

      {!loading && !error && courses.length > 0 && (
        <div className="course-grid" id="admin-course-grid">
          {courses.map(course => (
            <AdminCourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}
