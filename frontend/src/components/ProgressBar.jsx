import React from 'react';

/**
 * Reusable ledger-themed progress bar.
 *
 * Props:
 *   confirmed (int) — count of confirmed
 *   total (int)    — total count
 *   showLabels (bool) — render numeric label like "3 of 5"
 *   height (int)   — track height in px (default 6)
 */
export default function ProgressBar({ confirmed = 0, total = 0, showLabels = true, height = 6 }) {
  const safeTotal = Math.max(total, 0);
  const safeConfirmed = Math.min(Math.max(confirmed, 0), safeTotal);
  const pct = safeTotal === 0 ? 0 : Math.round((safeConfirmed / safeTotal) * 100);
  const isZero = safeConfirmed === 0 && safeTotal > 0;
  const isComplete = safeTotal > 0 && safeConfirmed === safeTotal;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
      <div
        className={`progress-track${isZero ? ' progress-track--empty' : ''}`}
        style={{ height }}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${safeConfirmed} of ${safeTotal} completed`}
      >
        <div
          className={`progress-fill${isZero ? ' is-zero' : ''}`}
          style={{ width: pct + '%' }}
        />
      </div>
      {showLabels && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span className="meta">
            {safeConfirmed} of {safeTotal} {isComplete ? '· complete' : ''}
          </span>
          <span
            className="meta"
            style={{ color: isComplete ? 'var(--accent-confirmed)' : 'var(--ink-muted)' }}
          >
            {pct}%
          </span>
        </div>
      )}
    </div>
  );
}
