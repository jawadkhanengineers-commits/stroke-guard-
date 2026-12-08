import { useMemo } from 'react';

/**
 * RiskGauge — Circular progress gauge showing stroke probability
 * with color transitions from green (LOW) through red (CRITICAL).
 */
export default function RiskGauge({ assessment }) {
  const probability = assessment?.stroke_probability ?? 0;
  const riskLevel = assessment?.risk_level ?? 'LOW';
  const reasoning = assessment?.reasoning ?? 'Awaiting first analysis cycle…';
  const factors = assessment?.contributing_factors ?? [];
  const actions = assessment?.recommended_actions ?? [];

  // Gauge SVG calculations
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const fillPercent = Math.min(probability, 1);
  const dashOffset = circumference * (1 - fillPercent);

  // Color based on risk level
  const riskColor = useMemo(() => {
    if (probability >= 0.8) return 'var(--risk-critical)';
    if (probability >= 0.5) return 'var(--risk-high)';
    if (probability >= 0.2) return 'var(--risk-moderate)';
    return 'var(--risk-low)';
  }, [probability]);

  const levelLabel = useMemo(() => {
    const map = {
      LOW: { text: 'LOW RISK', color: 'var(--risk-low)' },
      MODERATE: { text: 'MODERATE', color: 'var(--risk-moderate)' },
      HIGH: { text: 'HIGH RISK', color: 'var(--risk-high)' },
      CRITICAL: { text: 'CRITICAL', color: 'var(--risk-critical)' },
    };
    return map[riskLevel] || map.LOW;
  }, [riskLevel]);

  return (
    <div className="card risk-section" style={
      probability >= 0.8
        ? { borderColor: 'rgba(239, 68, 68, 0.4)', boxShadow: 'var(--shadow-glow-red)' }
        : {}
    }>
      {/* Circular Gauge */}
      <div className="risk-gauge">
        <svg className="risk-gauge__svg" viewBox="0 0 200 200">
          <circle
            className="risk-gauge__track"
            cx="100"
            cy="100"
            r={radius}
          />
          <circle
            className="risk-gauge__fill"
            cx="100"
            cy="100"
            r={radius}
            style={{
              stroke: riskColor,
              strokeDasharray: circumference,
              strokeDashoffset: dashOffset,
            }}
          />
        </svg>
        <div className="risk-gauge__center">
          <div className="risk-gauge__value" style={{ color: riskColor }}>
            {(probability * 100).toFixed(0)}
            <span style={{ fontSize: '1.2rem', opacity: 0.7 }}>%</span>
          </div>
          <div className="risk-gauge__label">Stroke Risk</div>
          <div className="risk-gauge__level" style={{ color: levelLabel.color }}>
            {levelLabel.text}
          </div>
        </div>
      </div>

      {/* Risk Details */}
      <div className="risk-info">
        <div className="card__header">
          <span className="card__title">AI Risk Analysis</span>
          <span className="card__icon">🤖</span>
        </div>
        <p className="risk-info__reasoning">{reasoning}</p>

        {factors.length > 0 && (
          <div className="risk-info__factors">
            {factors.map((factor, i) => (
              <span
                key={i}
                className={`risk-tag ${
                  probability >= 0.5 ? 'risk-tag--danger' : 'risk-tag--warning'
                }`}
              >
                {factor}
              </span>
            ))}
          </div>
        )}

        {actions.length > 0 && (
          <div style={{ marginTop: '1rem' }}>
            <div className="card__title" style={{ marginBottom: '0.5rem' }}>
              Recommended Actions
            </div>
            <div className="risk-info__factors">
              {actions.map((action, i) => (
                <span key={i} className="risk-tag">
                  💡 {action}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
