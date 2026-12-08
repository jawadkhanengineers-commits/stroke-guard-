import { useState } from 'react';

/**
 * VitalsInputPanel — Interactive input controls for physiological telemetry
 * and patient risk factors, allowing instant risk analysis without requiring a physical watch.
 */
export default function VitalsInputPanel({
  currentVitals,
  onApplyVitals,
  onAnalyze,
  isAnalyzing,
  onOpenBluetooth,
  bleConnected,
  deviceName,
}) {
  const [heartRate, setHeartRate] = useState(currentVitals.heartRate ?? 75);
  const [systolic, setSystolic] = useState(currentVitals.bloodPressure?.systolic ?? 120);
  const [diastolic, setDiastolic] = useState(currentVitals.bloodPressure?.diastolic ?? 80);
  const [spo2, setSpo2] = useState(currentVitals.spo2 ?? 98);
  const [hrv, setHrv] = useState(currentVitals.hrv ?? 45);
  const [ecgAnomaly, setEcgAnomaly] = useState(currentVitals.ecgAnomaly ?? false);

  // Patient risk profile
  const [age, setAge] = useState(55);
  const [hasHypertension, setHasHypertension] = useState(false);
  const [hasDiabetes, setHasDiabetes] = useState(false);
  const [hasPriorStroke, setHasPriorStroke] = useState(false);
  const [isSmoker, setIsSmoker] = useState(false);
  const [hasAFib, setHasAFib] = useState(false);

  const [expandedProfile, setExpandedProfile] = useState(false);

  // Preset Clinical Scenarios
  const applyPreset = (preset) => {
    if (preset === 'healthy') {
      setHeartRate(72);
      setSystolic(118);
      setDiastolic(76);
      setSpo2(99);
      setHrv(55);
      setEcgAnomaly(false);
      setAge(42);
      setHasHypertension(false);
      setHasDiabetes(false);
      setHasPriorStroke(false);
      setHasAFib(false);
      setEmergencyVitals(72, 118, 76, 99, 55, false);
    } else if (preset === 'moderate') {
      setHeartRate(96);
      setSystolic(145);
      setDiastolic(94);
      setSpo2(94);
      setHrv(26);
      setEcgAnomaly(false);
      setAge(68);
      setHasHypertension(true);
      setHasDiabetes(true);
      setHasPriorStroke(false);
      setHasAFib(false);
      setEmergencyVitals(96, 145, 94, 94, 26, false);
    } else if (preset === 'critical') {
      setHeartRate(132);
      setSystolic(192);
      setDiastolic(118);
      setSpo2(87);
      setHrv(12);
      setEcgAnomaly(true);
      setAge(74);
      setHasHypertension(true);
      setHasDiabetes(true);
      setHasPriorStroke(true);
      setHasAFib(true);
      setEmergencyVitals(132, 192, 118, 87, 12, true);
    }
  };

  const setEmergencyVitals = (hr, sys, dia, sp, hrvVal, ecg) => {
    onApplyVitals({
      heart_rate_bpm: hr,
      systolic_bp: sys,
      diastolic_bp: dia,
      spo2_percent: sp,
      hrv_ms: hrvVal,
      ecg_anomaly: ecg,
      timestamp: new Date().toISOString(),
    }, {
      age,
      hypertension: hasHypertension,
      diabetes: hasDiabetes,
      prior_stroke: hasPriorStroke,
      smoking: isSmoker,
      atrial_fibrillation: hasAFib,
    });
  };

  const handleApplyAndAnalyze = (e) => {
    if (e) e.preventDefault();
    const vitalsData = {
      heart_rate_bpm: Number(heartRate),
      systolic_bp: Number(systolic),
      diastolic_bp: Number(diastolic),
      spo2_percent: Number(spo2),
      hrv_ms: Number(hrv),
      ecg_anomaly: Boolean(ecgAnomaly),
      timestamp: new Date().toISOString(),
    };

    const profileData = {
      age: Number(age),
      known_conditions: [
        ...(hasHypertension ? ['Hypertension'] : []),
        ...(hasDiabetes ? ['Type 2 Diabetes'] : []),
        ...(hasPriorStroke ? ['Prior Stroke/TIA'] : []),
        ...(hasAFib ? ['Atrial Fibrillation'] : []),
      ],
      smoking: isSmoker,
    };

    onApplyVitals(vitalsData, profileData);
    if (onAnalyze) onAnalyze(vitalsData, profileData);
  };

  return (
    <div className="card" style={{ marginBottom: '1.25rem', padding: '1.25rem' }}>
      {/* Header with Quick Presets & BLE Status */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
        <div>
          <span style={{ fontSize: '1.05rem', fontWeight: '700', color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            🎛️ Patient Telemetry & Clinical Inputs
          </span>
          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
            Adjust any vital parameters or load a clinical scenario to analyze risk with Gemini AI.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>Quick Scenarios:</span>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => applyPreset('healthy')}
            style={{ padding: '0.32rem 0.7rem', fontSize: '0.78rem', borderColor: '#86efac', background: '#f0fdf4', color: 'var(--risk-low)' }}
          >
            🟢 Normal
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => applyPreset('moderate')}
            style={{ padding: '0.32rem 0.7rem', fontSize: '0.78rem', borderColor: '#fcd34d', background: '#fffbeb', color: 'var(--risk-moderate)' }}
          >
            🟡 Moderate Risk
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => applyPreset('critical')}
            style={{ padding: '0.32rem 0.7rem', fontSize: '0.78rem', borderColor: '#fca5a5', background: '#fef2f2', color: 'var(--risk-critical)' }}
          >
            🔴 Critical Crisis
          </button>

          {!bleConnected ? (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={onOpenBluetooth}
              style={{ padding: '0.32rem 0.8rem', fontSize: '0.78rem', borderColor: '#a5f3fc', background: '#ecfeff', color: 'var(--accent-cyan-deep)' }}
            >
              ⌚ Pair Watch (Optional)
            </button>
          ) : (
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--risk-low)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              ✓ Paired with {deviceName}
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleApplyAndAnalyze}>
        {/* Core Vitals Controls */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: '0.75rem',
          marginBottom: '1rem',
        }}>
          {/* Heart Rate */}
          <div style={{ background: 'var(--bg-surface-soft)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              <span>❤️ Heart Rate</span>
              <strong style={{ color: heartRate > 100 ? 'var(--risk-critical)' : 'var(--accent-blue)' }}>{heartRate} BPM</strong>
            </label>
            <input
              type="range"
              min="40"
              max="180"
              value={heartRate}
              onChange={(e) => setHeartRate(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent-blue)' }}
            />
          </div>

          {/* Blood Pressure (Systolic) */}
          <div style={{ background: 'var(--bg-surface-soft)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              <span>🩺 Systolic BP</span>
              <strong style={{ color: systolic > 140 ? 'var(--risk-critical)' : 'var(--accent-cyan-deep)' }}>{systolic} mmHg</strong>
            </label>
            <input
              type="range"
              min="80"
              max="210"
              value={systolic}
              onChange={(e) => setSystolic(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent-cyan-deep)' }}
            />
          </div>

          {/* Blood Pressure (Diastolic) */}
          <div style={{ background: 'var(--bg-surface-soft)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              <span>🩺 Diastolic BP</span>
              <strong style={{ color: diastolic > 90 ? 'var(--risk-critical)' : 'var(--accent-cyan-deep)' }}>{diastolic} mmHg</strong>
            </label>
            <input
              type="range"
              min="50"
              max="130"
              value={diastolic}
              onChange={(e) => setDiastolic(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent-cyan-deep)' }}
            />
          </div>

          {/* SpO2 */}
          <div style={{ background: 'var(--bg-surface-soft)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              <span>💧 SpO₂ Oxygen</span>
              <strong style={{ color: spo2 < 92 ? 'var(--risk-critical)' : 'var(--accent-cyan)' }}>{spo2}%</strong>
            </label>
            <input
              type="range"
              min="75"
              max="100"
              value={spo2}
              onChange={(e) => setSpo2(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent-cyan)' }}
            />
          </div>

          {/* HRV */}
          <div style={{ background: 'var(--bg-surface-soft)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              <span>📊 HRV (RMSSD)</span>
              <strong style={{ color: hrv < 20 ? 'var(--risk-critical)' : 'var(--accent-teal)' }}>{hrv} ms</strong>
            </label>
            <input
              type="range"
              min="5"
              max="100"
              value={hrv}
              onChange={(e) => setHrv(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent-teal)' }}
            />
          </div>

          {/* ECG Anomaly Toggle */}
          <div style={{ background: 'var(--bg-surface-soft)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              💓 Cardiac Rhythm
            </label>
            <button
              type="button"
              onClick={() => setEcgAnomaly(!ecgAnomaly)}
              className="btn btn--sm"
              style={{
                width: '100%',
                padding: '0.38rem',
                fontSize: '0.76rem',
                backgroundColor: ecgAnomaly ? '#fef2f2' : '#ecfdf5',
                border: `1px solid ${ecgAnomaly ? '#fca5a5' : '#86efac'}`,
                color: ecgAnomaly ? 'var(--risk-critical)' : 'var(--risk-low)',
              }}
            >
              {ecgAnomaly ? '⚠️ AFib Anomaly' : '✓ Normal Sinus'}
            </button>
          </div>
        </div>

        {/* Expandable Patient Risk Profile */}
        <div style={{ marginBottom: '1rem' }}>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => setExpandedProfile(!expandedProfile)}
            style={{ fontSize: '0.8rem', padding: '0.35rem 0.85rem', color: 'var(--text-secondary)' }}
          >
            {expandedProfile ? '▲ Hide Patient Risk Factors' : '▼ Patient Clinical History & Risk Factors (Age, Hypertension, etc.)'}
          </button>

          {expandedProfile && (
            <div style={{
              marginTop: '0.75rem',
              padding: '0.9rem',
              background: 'var(--bg-surface-soft)',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-subtle)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
              gap: '0.75rem',
              fontSize: '0.84rem',
              fontWeight: 500,
              color: 'var(--text-primary)',
            }}>
              <div>
                <label style={{ display: 'block', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '0.25rem' }}>Patient Age</label>
                <input
                  type="number"
                  min="18"
                  max="110"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  style={{ width: '100%', padding: '0.4rem 0.5rem', background: '#ffffff', border: '1px solid var(--border-glow)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', fontWeight: 600 }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={hasHypertension} onChange={(e) => setHasHypertension(e.target.checked)} />
                <span>Hypertension</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={hasDiabetes} onChange={(e) => setHasDiabetes(e.target.checked)} />
                <span>Diabetes</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={hasPriorStroke} onChange={(e) => setHasPriorStroke(e.target.checked)} />
                <span>Prior Stroke / TIA</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={hasAFib} onChange={(e) => setHasAFib(e.target.checked)} />
                <span>Atrial Fibrillation</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={isSmoker} onChange={(e) => setIsSmoker(e.target.checked)} />
                <span>Smoker</span>
              </label>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button
            type="submit"
            className="btn btn--primary"
            disabled={isAnalyzing}
            style={{ minWidth: '220px', padding: '0.65rem 1.5rem', fontWeight: '700' }}
          >
            {isAnalyzing ? '🧠 Gemini AI Analyzing…' : '⚡ Run AI Stroke Risk Analysis'}
          </button>
        </div>
      </form>
    </div>
  );
}
