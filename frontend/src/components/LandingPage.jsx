/**
 * LandingPage — Introduction page (Default route `/`)
 * Introduces StrokeGuard AI's cerebrovascular monitoring workflow
 * and routes users to Sign In / Sign Up before entering the dashboard.
 */
export default function LandingPage({ isAuthenticated, onNavigate }) {
  const handlePrimaryCta = () => {
    onNavigate(isAuthenticated ? '/dashboard' : '/signin');
  };

  return (
    <div className="app landing">
      {/* Medical Disclaimer Banner */}
      <div className="disclaimer">
        <span className="disclaimer__icon">⚠️</span>
        <strong>MEDICAL DISCLAIMER:</strong> This is an AI-assisted risk estimation tool and is{' '}
        <strong>NOT</strong> a certified medical device. It does not replace professional diagnosis.
      </div>

      {/* Minimal Brand Header */}
      <header className="header">
        <div className="header__brand">
          <div className="header__logo">🧠</div>
          <div>
            <div className="header__title">StrokeGuard AI</div>
            <div className="header__subtitle">Real-Time Cerebrovascular Risk Monitor</div>
          </div>
        </div>

        <div className="header__status">
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={handlePrimaryCta}
          >
            {isAuthenticated ? 'Open Monitor →' : 'Sign In'}
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="landing__main">
        <section className="landing__hero">
          <div className="landing__copy">
            <div className="landing__eyebrow">
              <span className="status-dot status-dot--green" />
              WEARABLE TELEMETRY + GEMINI AI INFERENCE
            </div>

            <h1 className="landing__headline">
              Early Cerebrovascular Risk Detection from Real-Time Biometrics
            </h1>

            <p className="landing__subtitle">
              StrokeGuard AI analyzes 10-minute rolling windows of heart rate, HRV, SpO₂,
              blood pressure, and ECG rhythm alongside local barometric pressure and air
              quality to estimate 2–12 hour stroke risk and trigger emergency escalation.
            </p>

            <div className="landing__actions">
              <button
                type="button"
                className="btn btn--primary btn--lg"
                onClick={handlePrimaryCta}
              >
                {isAuthenticated ? 'Go to Risk Monitor →' : 'Get Started →'}
              </button>
            </div>
          </div>

          {/* Domain-Specific Inline SVG Illustration: Cerebrovascular Telemetry & Risk Engine */}
          <div className="card landing__visual" aria-label="Cerebrovascular telemetry and risk assessment illustration">
            <svg
              viewBox="0 0 460 320"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="landing__svg"
              role="img"
              aria-labelledby="strokeguard-diagram-title"
            >
              <title id="strokeguard-diagram-title">
                StrokeGuard AI Cerebrovascular Telemetry Diagram
              </title>
              <defs>
                <linearGradient id="sg-grad-primary" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#0e7490" />
                  <stop offset="55%" stopColor="#0891b2" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
                <linearGradient id="sg-grad-ecg" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="50%" stopColor="#0284c7" />
                  <stop offset="100%" stopColor="#15803d" />
                </linearGradient>
                <radialGradient id="sg-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Subtle clinical cyan grid background */}
              <g stroke="#e0f2fe" strokeWidth="1">
                <line x1="0" y1="64" x2="460" y2="64" />
                <line x1="0" y1="128" x2="460" y2="128" />
                <line x1="0" y1="192" x2="460" y2="192" />
                <line x1="0" y1="256" x2="460" y2="256" />
                <line x1="92" y1="0" x2="92" y2="320" />
                <line x1="184" y1="0" x2="184" y2="320" />
                <line x1="276" y1="0" x2="276" y2="320" />
                <line x1="368" y1="0" x2="368" y2="320" />
              </g>

              {/* Central Neuro-Vascular Glow */}
              <circle cx="230" cy="135" r="115" fill="url(#sg-glow)" />

              {/* Stylized Brain Hemisphere & Vascular Paths */}
              <g transform="translate(152, 46)">
                {/* Outer cerebral silhouette */}
                <path
                  d="M78 18 C50 18 28 36 24 62 C12 68 6 82 10 96 C12 108 22 118 34 122 C38 138 54 148 72 146 L78 146 L84 146 C102 148 118 138 122 122 C134 118 144 108 146 96 C150 82 144 68 132 62 C128 36 106 18 78 18 Z"
                  fill="#ffffff"
                  stroke="url(#sg-grad-primary)"
                  strokeWidth="2.4"
                />
                {/* Midline fissure */}
                <path d="M78 24 L78 140" stroke="#a5f3fc" strokeWidth="1.6" strokeDasharray="4 4" />
                {/* Left & Right cerebral arterial branches */}
                <path
                  d="M78 108 C64 98 56 80 42 74 M60 88 C52 72 56 54 66 44 M78 108 C92 98 100 80 114 74 M96 88 C104 72 100 54 90 44"
                  stroke="#0891b2"
                  strokeWidth="2"
                  strokeLinecap="round"
                  fill="none"
                />
                {/* Synaptic / arterial monitoring nodes */}
                <circle cx="42" cy="74" r="4.2" fill="#06b6d4" />
                <circle cx="66" cy="44" r="3.8" fill="#0284c7" />
                <circle cx="114" cy="74" r="4.2" fill="#06b6d4" />
                <circle cx="90" cy="44" r="3.8" fill="#0284c7" />
                <circle cx="78" cy="108" r="4.8" fill="#15803d" />
              </g>

              {/* Telemetry Readout Chips */}
              <g>
                <rect x="24" y="42" width="118" height="46" rx="8" fill="#ffffff" stroke="#a5f3fc" strokeWidth="1.2" />
                <text x="34" y="60" fill="#3e687e" fontSize="9" fontFamily="Inter, sans-serif" fontWeight="700">HEART RATE / HRV</text>
                <text x="34" y="77" fill="#082f49" fontSize="12.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">72 BPM · 45 ms</text>

                <rect x="318" y="42" width="118" height="46" rx="8" fill="#ffffff" stroke="#a5f3fc" strokeWidth="1.2" />
                <text x="328" y="60" fill="#3e687e" fontSize="9" fontFamily="Inter, sans-serif" fontWeight="700">BLOOD OXYGEN</text>
                <text x="328" y="77" fill="#0e7490" fontSize="12.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">98.5% SpO₂</text>

                <rect x="24" y="148" width="118" height="46" rx="8" fill="#ffffff" stroke="#a5f3fc" strokeWidth="1.2" />
                <text x="34" y="166" fill="#3e687e" fontSize="9" fontFamily="Inter, sans-serif" fontWeight="700">BLOOD PRESSURE</text>
                <text x="34" y="183" fill="#082f49" fontSize="12.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">120 / 80 mmHg</text>

                <rect x="318" y="148" width="118" height="46" rx="8" fill="#ffffff" stroke="#86efac" strokeWidth="1.2" />
                <text x="328" y="166" fill="#3e687e" fontSize="9" fontFamily="Inter, sans-serif" fontWeight="700">2–12H RISK INDEX</text>
                <text x="328" y="183" fill="#15803d" fontSize="12.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">LOW · 10-MIN WIN</text>
              </g>

              {/* Live ECG / PPG Waveform Strip */}
              <rect x="24" y="222" width="412" height="72" rx="10" fill="#f0fafe" stroke="#bae6fd" strokeWidth="1.2" />
              <text x="38" y="241" fill="#0e7490" fontSize="9.5" fontFamily="Inter, sans-serif" fontWeight="700" letterSpacing="0.6">
                CONTINUOUS ECG &amp; R-R INTERVAL TELEMETRY
              </text>
              <path
                d="M36 270 L84 270 L94 264 L102 270 L110 270 L116 276 L124 244 L132 282 L140 270 L156 270 L166 262 L176 270 L236 270 L246 264 L254 270 L262 270 L268 276 L276 244 L284 282 L292 270 L308 270 L318 262 L328 270 L388 270 L398 264 L406 270 L424 270"
                stroke="url(#sg-grad-ecg)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </div>
        </section>

        {/* Concise Core Capabilities */}
        <section className="landing__features">
          <div className="card landing__feature-card">
            <div className="landing__feature-icon">⌚</div>
            <h2 className="landing__feature-title">BLE Smartwatch &amp; Clinical Inputs</h2>
            <p className="landing__feature-desc">
              Pair a Fire-Boltt or any Bluetooth LE smartwatch directly in the browser, or enter blood pressure, SpO₂, and patient history manually.
            </p>
          </div>

          <div className="card landing__feature-card">
            <div className="landing__feature-icon">🧠</div>
            <h2 className="landing__feature-title">Gemini AI Risk Engine</h2>
            <p className="landing__feature-desc">
              Evaluates tachycardia, irregular R-R intervals, hypoxemia, and hypertensive crises over a 10-minute rolling window.
            </p>
          </div>

          <div className="card landing__feature-card">
            <div className="landing__feature-icon">🚨</div>
            <h2 className="landing__feature-title">Environment &amp; Alert Escalation</h2>
            <p className="landing__feature-desc">
              Tracks barometric pressure drops and AQI via OpenWeatherMap and escalates critical risk alerts to emergency contacts.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
