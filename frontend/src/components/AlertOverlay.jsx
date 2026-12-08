/**
 * AlertOverlay — Full-screen critical alert modal with countdown timer
 */
export default function AlertOverlay({ alert, countdown, onAcknowledge }) {
  const probability = alert?.risk_assessment?.stroke_probability ?? 0;
  const reasoning = alert?.risk_assessment?.reasoning ?? '';

  return (
    <div className="alert-overlay">
      <div className="alert-modal">
        <div className="alert-modal__icon">🚨</div>
        <div className="alert-modal__title">Critical Stroke Risk Detected</div>

        <div className="alert-modal__probability">
          {(probability * 100).toFixed(0)}%
        </div>

        <div className="alert-modal__reasoning">{reasoning}</div>

        <div className="alert-modal__countdown">
          {countdown > 0 ? (
            <>
              ⏱️ Emergency contacts will be notified in <strong>{countdown}s</strong> unless acknowledged
            </>
          ) : (
            <>📱 Emergency contacts have been notified</>
          )}
        </div>

        <div className="alert-modal__actions">
          <button className="btn btn--danger btn--lg" onClick={onAcknowledge}>
            ✓ I'm Aware — Cancel Escalation
          </button>
          <a
            href="tel:911"
            className="btn btn--ghost btn--lg"
            style={{ textDecoration: 'none', color: 'var(--text-primary)' }}
          >
            📞 Call 911
          </a>
        </div>

        <div style={{ marginTop: '1.5rem', fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
          This is an AI-generated risk assessment. If you are experiencing symptoms such as
          sudden numbness, confusion, trouble speaking, vision problems, severe headache, or
          difficulty walking — <strong>call emergency services immediately</strong>.
        </div>
      </div>
    </div>
  );
}
