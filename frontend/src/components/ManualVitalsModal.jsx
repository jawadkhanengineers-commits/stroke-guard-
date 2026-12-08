import { useState } from 'react';

/**
 * ManualVitalsModal — Allows the user to enter on-demand readings
 * (such as Blood Pressure or SpO2 measured on their watch face)
 * to complement the watch's live heart rate stream.
 */
export default function ManualVitalsModal({ isOpen, onClose, onSubmit, currentHR }) {
  const [systolic, setSystolic] = useState('120');
  const [diastolic, setDiastolic] = useState('80');
  const [spo2, setSpo2] = useState('98');
  const [hr, setHr] = useState(currentHR ? String(currentHR) : '72');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      systolic_bp: systolic ? parseInt(systolic, 10) : null,
      diastolic_bp: diastolic ? parseInt(diastolic, 10) : null,
      spo2_percent: spo2 ? parseFloat(spo2) : null,
      heart_rate_bpm: hr ? parseInt(hr, 10) : null,
      timestamp: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '1rem',
    }}>
      <div className="card" style={{
        maxWidth: '440px',
        width: '100%',
        padding: '1.75rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-glow)',
        boxShadow: 'var(--shadow-lg)',
        background: '#ffffff',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            🩺 Log Watch Vitals Reading
          </h3>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '1.2rem' }}
          >
            ✕
          </button>
        </div>

        <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '1.25rem', lineHeight: 1.55 }}>
          Many smartwatches (like Fire-Boltt) measure Blood Pressure and SpO₂ on-demand on the watch screen.
          Enter your readings here to feed them into the Gemini AI stroke risk engine.
        </p>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
                Systolic BP (mmHg)
              </label>
              <input
                type="number"
                min="50"
                max="250"
                value={systolic}
                onChange={(e) => setSystolic(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.7rem',
                  background: '#ffffff',
                  border: '1.5px solid var(--border-glow)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text-primary)',
                  fontSize: '0.92rem',
                  fontWeight: 600,
                }}
                placeholder="120"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
                Diastolic BP (mmHg)
              </label>
              <input
                type="number"
                min="30"
                max="160"
                value={diastolic}
                onChange={(e) => setDiastolic(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.7rem',
                  background: '#ffffff',
                  border: '1.5px solid var(--border-glow)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text-primary)',
                  fontSize: '0.92rem',
                  fontWeight: 600,
                }}
                placeholder="80"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
                Blood Oxygen (SpO₂ %)
              </label>
              <input
                type="number"
                min="70"
                max="100"
                step="0.5"
                value={spo2}
                onChange={(e) => setSpo2(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.7rem',
                  background: '#ffffff',
                  border: '1.5px solid var(--border-glow)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text-primary)',
                  fontSize: '0.92rem',
                  fontWeight: 600,
                }}
                placeholder="98"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
                Heart Rate (BPM)
              </label>
              <input
                type="number"
                min="30"
                max="220"
                value={hr}
                onChange={(e) => setHr(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.7rem',
                  background: '#ffffff',
                  border: '1.5px solid var(--border-glow)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text-primary)',
                  fontSize: '0.92rem',
                  fontWeight: 600,
                }}
                placeholder="72"
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={onClose}
              style={{ padding: '0.5rem 1rem' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn--primary"
              style={{ padding: '0.5rem 1.25rem' }}
            >
              Save & Send to AI
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
