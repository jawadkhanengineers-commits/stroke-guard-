import { useMemo } from 'react';

/**
 * Sparkline — Tiny SVG line chart for vital sign history
 */
function Sparkline({ data, color, min, max }) {
  const path = useMemo(() => {
    if (!data || data.length < 2) return '';

    const width = 100;
    const height = 40;
    const padding = 2;
    const effectiveMin = min ?? Math.min(...data);
    const effectiveMax = max ?? Math.max(...data);
    const range = effectiveMax - effectiveMin || 1;

    const points = data.map((val, i) => {
      const x = padding + (i / (data.length - 1)) * (width - padding * 2);
      const y = height - padding - ((val - effectiveMin) / range) * (height - padding * 2);
      return `${x},${y}`;
    });

    return `M${points.join(' L')}`;
  }, [data, min, max]);

  const areaPath = useMemo(() => {
    if (!path) return '';
    return `${path} L100,40 L0,40 Z`;
  }, [path]);

  return (
    <div className="vital-card__sparkline">
      <svg viewBox="0 0 100 40" preserveAspectRatio="none">
        {areaPath && (
          <path d={areaPath} className="sparkline-area" fill={color} />
        )}
        {path && (
          <path d={path} className="sparkline-path" stroke={color} />
        )}
      </svg>
    </div>
  );
}

/**
 * VitalSigns — Grid of vital sign cards with real-time values from smartwatch
 */
export default function VitalSigns({
  heartRate,
  spo2,
  bloodPressure,
  hrv,
  ecgAnomaly,
  hrHistory,
  spo2History,
  bpHistory,
  hrvHistory,
  onOpenManualEntry,
}) {
  // Determine if values are in warning/danger zones
  const hrStatus = useMemo(() => {
    if (heartRate == null) return 'idle';
    if (heartRate > 120 || heartRate < 50) return 'danger';
    if (heartRate > 100 || heartRate < 55) return 'warning';
    return 'normal';
  }, [heartRate]);

  const spo2Status = useMemo(() => {
    if (spo2 == null) return 'idle';
    if (spo2 < 90) return 'danger';
    if (spo2 < 94) return 'warning';
    return 'normal';
  }, [spo2]);

  const bpStatus = useMemo(() => {
    if (!bloodPressure) return 'idle';
    if (bloodPressure.systolic > 180 || bloodPressure.diastolic > 120) return 'danger';
    if (bloodPressure.systolic > 140 || bloodPressure.diastolic > 90) return 'warning';
    return 'normal';
  }, [bloodPressure]);

  const statusColor = (status) => {
    if (status === 'danger') return 'var(--risk-critical)';
    if (status === 'warning') return 'var(--risk-moderate)';
    if (status === 'idle') return 'var(--text-muted)';
    return 'var(--text-primary)';
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <div style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
          Live Watch Telemetry
        </div>
        {onOpenManualEntry && (
          <button
            className="btn btn--ghost btn--sm"
            onClick={onOpenManualEntry}
            style={{ fontSize: '0.75rem', padding: '0.35rem 0.75rem' }}
          >
            ✏️ Log BP / SpO₂ Reading
          </button>
        )}
      </div>

      <div className="vitals-grid">
        {/* Heart Rate */}
        <div className="card vital-card vital-card--hr">
          <div className="card__header">
            <span className="card__title">Heart Rate</span>
            <span className="card__icon">❤️</span>
          </div>
          <div className="vital-card__value-row">
            <span
              className="vital-card__value pulse-value"
              key={heartRate}
              style={{ color: statusColor(hrStatus) }}
            >
              {heartRate ?? '—'}
            </span>
            <span className="vital-card__unit">BPM</span>
          </div>
          <div className="vital-card__label">
            {heartRate == null && 'Awaiting watch stream…'}
            {hrStatus === 'danger' && '⚠️ Abnormal rhythm/rate'}
            {hrStatus === 'warning' && '⚡ Elevated'}
            {hrStatus === 'normal' && '✓ Normal range (60-100)'}
          </div>
          <Sparkline data={hrHistory} color="var(--accent-blue)" min={40} max={160} />
        </div>

        {/* SpO2 */}
        <div className="card vital-card vital-card--spo2">
          <div className="card__header">
            <span className="card__title">Blood Oxygen</span>
            <span className="card__icon">💧</span>
          </div>
          <div className="vital-card__value-row">
            <span
              className="vital-card__value pulse-value"
              key={spo2}
              style={{ color: statusColor(spo2Status) }}
            >
              {spo2 != null ? spo2.toFixed(1) : '—'}
            </span>
            <span className="vital-card__unit">% SpO₂</span>
          </div>
          <div className="vital-card__label">
            {spo2 == null && 'Awaiting measurement…'}
            {spo2Status === 'danger' && '⚠️ Hypoxemia (<90%)'}
            {spo2Status === 'warning' && '⚡ Below optimal (90-94%)'}
            {spo2Status === 'normal' && '✓ Optimal saturation'}
          </div>
          <Sparkline data={spo2History} color="var(--accent-cyan)" min={85} max={100} />
        </div>

        {/* Blood Pressure */}
        <div className="card vital-card vital-card--bp">
          <div className="card__header">
            <span className="card__title">Blood Pressure</span>
            <span className="card__icon">🩺</span>
          </div>
          <div className="vital-card__value-row">
            <span
              className="vital-card__value pulse-value"
              key={bloodPressure ? `${bloodPressure.systolic}-${bloodPressure.diastolic}` : 'none'}
              style={{ color: statusColor(bpStatus) }}
            >
              {bloodPressure
                ? `${Math.round(bloodPressure.systolic)}/${Math.round(bloodPressure.diastolic)}`
                : '— / —'}
            </span>
            <span className="vital-card__unit">mmHg</span>
          </div>
          <div className="vital-card__label">
            {!bloodPressure && 'Awaiting measurement / manual entry'}
            {bpStatus === 'danger' && '⚠️ Hypertensive crisis (>180/120)'}
            {bpStatus === 'warning' && '⚡ Elevated (>140/90)'}
            {bpStatus === 'normal' && '✓ Normal range (<120/80)'}
          </div>
          <Sparkline data={bpHistory} color="var(--accent-cyan-deep)" min={90} max={200} />
        </div>

        {/* HRV */}
        <div className="card vital-card vital-card--hrv">
          <div className="card__header">
            <span className="card__title">Heart Rate Variability</span>
            <span className="card__icon">📊</span>
          </div>
          <div className="vital-card__value-row">
            <span
              className="vital-card__value pulse-value"
              key={hrv}
              style={{
                color: hrv && hrv < 20 ? 'var(--risk-critical)' : hrv ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              {hrv != null ? Math.round(hrv) : '—'}
            </span>
            <span className="vital-card__unit">ms RMSSD</span>
          </div>
          <div className="vital-card__label">
            {hrv == null && 'Derived from watch R-R intervals'}
            {hrv && hrv < 20 && '⚠️ Low autonomic function'}
            {hrv && hrv >= 20 && '✓ Healthy variability'}
          </div>
          <Sparkline data={hrvHistory} color="var(--accent-teal)" min={10} max={80} />
        </div>

        {/* ECG Anomaly */}
        <div className="card vital-card vital-card--ecg">
          <div className="card__header">
            <span className="card__title">Rhythm / ECG Status</span>
            <span className="card__icon">💓</span>
          </div>
          <div className="vital-card__value-row">
            <span
              className="vital-card__value"
              style={{
                color: ecgAnomaly ? 'var(--risk-critical)' : 'var(--risk-low)',
                fontSize: '1.35rem',
              }}
            >
              {ecgAnomaly ? '⚠️ ANOMALY' : heartRate ? '✓ SINUS RHYTHM' : '— MONITORING'}
            </span>
          </div>
          <div className="vital-card__label">
            {ecgAnomaly
              ? 'Irregular rhythm detected — possible arrhythmia'
              : heartRate
                ? 'Rhythm within regular pacing'
                : 'Waiting for live watch telemetry'}
          </div>
        </div>
      </div>
    </div>
  );
}
