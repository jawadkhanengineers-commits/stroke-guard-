/**
 * BluetoothConnect — Smartwatch pairing panel for Fire-Boltt and any BLE watch
 */
export default function BluetoothConnect({
  onConnect,
  isAvailable,
  isPairing,
  error,
  onClearError,
}) {
  return (
    <div className="card bt-panel" style={{ textAlign: 'left', maxWidth: '680px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <div className="bt-panel__icon" style={{ fontSize: '3rem', margin: '0 0 0.5rem 0' }}>⌚</div>
        <div className="bt-panel__title" style={{ fontSize: '1.25rem', fontWeight: '700' }}>
          Connect Fire-Boltt or Bluetooth Smartwatch
        </div>
        <div className="bt-panel__desc" style={{ maxWidth: '520px', margin: '0.5rem auto 0 auto' }}>
          Stream real-time heart rate, HRV, blood pressure, and SpO₂ directly from your watch
          into StrokeGuard AI for predictive risk assessment.
        </div>
      </div>

      {error && (
        <div style={{
          padding: '0.75rem 1rem',
          marginBottom: '1.25rem',
          background: 'rgba(239, 68, 68, 0.1)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: 'var(--radius-md)',
          color: 'var(--risk-critical)',
          fontSize: '0.82rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <span>⚠️ {error}</span>
          {onClearError && (
            <button
              onClick={onClearError}
              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1rem' }}
            >
              ✕
            </button>
          )}
        </div>
      )}

      {/* Pairing Action */}
      <div style={{ textAlign: 'center', margin: '1.5rem 0' }}>
        {isAvailable ? (
          <button
            className="btn btn--primary btn--lg"
            onClick={onConnect}
            disabled={isPairing}
            style={{ minWidth: '260px' }}
          >
            {isPairing ? '⏳ Searching for Watch…' : '🔗 Pair Smartwatch via Bluetooth'}
          </button>
        ) : (
          <div>
            <button className="btn btn--ghost btn--lg" disabled>
              Bluetooth Unavailable in this Browser
            </button>
            <div style={{ marginTop: '0.5rem', color: 'var(--risk-critical)', fontSize: '0.78rem' }}>
              Web Bluetooth requires <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong> on desktop or Android over HTTPS/localhost.
            </div>
          </div>
        )}
      </div>

      {/* Setup Checklist for Fire-Boltt & other smartwatches */}
      <div style={{
        marginTop: '1.5rem',
        padding: '1.25rem',
        background: 'var(--bg-surface-soft)',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-subtle)',
        fontSize: '0.86rem',
        lineHeight: 1.6,
      }}>
        <div style={{ fontWeight: '600', color: 'var(--text-primary)', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span>📋</span> Smartwatch Pairing Checklist (Fire-Boltt, Noise, boAt, Amazfit, etc.):
        </div>
        <ol style={{ paddingLeft: '1.2rem', margin: 0, color: 'var(--text-secondary)' }}>
          <li style={{ marginBottom: '0.4rem' }}>
            <strong>Disconnect from phone:</strong> Bluetooth smartwatches can only connect to one device at a time. Turn off Bluetooth on your phone or unpair from the <em>Da Fit / Fire-Boltt</em> app.
          </li>
          <li style={{ marginBottom: '0.4rem' }}>
            <strong>Wake up watch:</strong> Tap your watch screen so the display is awake and actively broadcasting BLE packets.
          </li>
          <li style={{ marginBottom: '0.4rem' }}>
            <strong>Enable Continuous HR:</strong> On your watch or settings, ensure continuous heart rate monitoring is enabled so the watch continuously streams data.
          </li>
          <li>
            <strong>Select in Chrome:</strong> Click the button above, then pick your watch from the browser's Bluetooth list.
          </li>
        </ol>
      </div>

      <div style={{
        marginTop: '1rem',
        fontSize: '0.72rem',
        color: 'var(--text-muted)',
        textAlign: 'center',
      }}>
        Supported GATT profiles: Heart Rate (0x180D), Blood Pressure (0x1810), Pulse Oximetry (0x1822), and vendor telemetry profiles.
      </div>
    </div>
  );
}
