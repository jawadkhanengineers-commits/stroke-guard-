/**
 * Timeline — Scrollable log of risk assessment history
 */
export default function Timeline({ history }) {
  if (!history || history.length === 0) {
    return (
      <div className="card">
        <div className="card__header">
          <span className="card__title">Assessment Timeline</span>
          <span className="card__icon">📜</span>
        </div>
        <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
          No assessments yet — waiting for first inference cycle…
        </div>
      </div>
    );
  }

  const formatTime = (ts) => {
    try {
      const d = new Date(ts);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return '—';
    }
  };

  const levelClass = (level) => {
    const map = { LOW: 'low', MODERATE: 'moderate', HIGH: 'high', CRITICAL: 'critical' };
    return map[level] || 'low';
  };

  const levelColor = (level) => {
    const map = {
      LOW: 'var(--risk-low)',
      MODERATE: 'var(--risk-moderate)',
      HIGH: 'var(--risk-high)',
      CRITICAL: 'var(--risk-critical)',
    };
    return map[level] || 'var(--text-muted)';
  };

  return (
    <div className="card">
      <div className="card__header">
        <span className="card__title">Assessment Timeline</span>
        <span className="card__icon">📜</span>
      </div>

      <div className="timeline">
        {history.map((entry, i) => (
          <div
            key={i}
            className={`timeline-entry timeline-entry--${levelClass(entry.risk_level)}`}
          >
            <span className="timeline-entry__time">
              {formatTime(entry.timestamp)}
            </span>
            <span className="timeline-entry__content">
              {entry.reasoning || 'Assessment completed'}
            </span>
            <span
              className="timeline-entry__score"
              style={{ color: levelColor(entry.risk_level) }}
            >
              {(entry.stroke_probability * 100).toFixed(0)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
