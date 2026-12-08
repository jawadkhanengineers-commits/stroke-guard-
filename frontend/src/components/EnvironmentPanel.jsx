/**
 * EnvironmentPanel — Weather & air quality data display
 */
export default function EnvironmentPanel({ data }) {
  if (!data) {
    return (
      <div className="card">
        <div className="card__header">
          <span className="card__title">Environment</span>
          <span className="card__icon">🌤️</span>
        </div>
        <div style={{ textAlign: 'center', padding: '1rem 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
          Awaiting location data…
        </div>
      </div>
    );
  }

  const pressureWarning = data.pressure_trend === 'falling';
  const tempWarning = data.temperature_celsius != null && data.temperature_celsius < -10;
  const aqiWarning = data.aqi != null && data.aqi > 100;

  return (
    <div className="card">
      <div className="card__header">
        <span className="card__title">Environment</span>
        <span className="card__icon">🌤️</span>
      </div>

      <div className="env-grid">
        <div className="env-item" style={tempWarning ? { borderColor: 'rgba(239,68,68,0.3)' } : {}}>
          <div className="env-item__label">🌡️ Temperature</div>
          <div className="env-item__value">
            {data.temperature_celsius?.toFixed(1) ?? '—'}
            <span className="env-item__unit"> °C</span>
          </div>
        </div>

        <div className="env-item" style={pressureWarning ? { borderColor: 'rgba(245,158,11,0.3)' } : {}}>
          <div className="env-item__label">
            📊 Pressure {pressureWarning && '⚠️'}
          </div>
          <div className="env-item__value">
            {data.barometric_pressure_hpa?.toFixed(0) ?? '—'}
            <span className="env-item__unit"> hPa</span>
          </div>
        </div>

        <div className="env-item">
          <div className="env-item__label">💧 Humidity</div>
          <div className="env-item__value">
            {data.humidity_percent?.toFixed(0) ?? '—'}
            <span className="env-item__unit"> %</span>
          </div>
        </div>

        <div className="env-item" style={aqiWarning ? { borderColor: 'rgba(239,68,68,0.3)' } : {}}>
          <div className="env-item__label">
            🌫️ AQI {aqiWarning && '⚠️'}
          </div>
          <div className="env-item__value">
            {data.aqi ?? '—'}
          </div>
        </div>

        <div className="env-item">
          <div className="env-item__label">PM2.5</div>
          <div className="env-item__value">
            {data.pm25?.toFixed(1) ?? '—'}
            <span className="env-item__unit"> µg/m³</span>
          </div>
        </div>

        <div className="env-item">
          <div className="env-item__label">PM10</div>
          <div className="env-item__value">
            {data.pm10?.toFixed(1) ?? '—'}
            <span className="env-item__unit"> µg/m³</span>
          </div>
        </div>
      </div>

      {data.weather_description && (
        <div style={{
          marginTop: '0.75rem',
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
          textAlign: 'center',
          textTransform: 'capitalize',
        }}>
          {data.weather_description} — Pressure {data.pressure_trend || 'stable'}
        </div>
      )}
    </div>
  );
}
