import { useState, useEffect, useCallback, useRef } from 'react';
import bluetoothService, { BluetoothService } from '../services/bluetooth';
import wsService from '../services/websocket';
import audioService from '../services/audio';
import { AudioAlertService } from '../services/audio';
import RiskGauge from './RiskGauge';
import VitalSigns from './VitalSigns';
import BluetoothConnect from './BluetoothConnect';
import EnvironmentPanel from './EnvironmentPanel';
import AlertOverlay from './AlertOverlay';
import EmergencyContacts from './EmergencyContacts';
import Timeline from './Timeline';
import VitalsInputPanel from './VitalsInputPanel';
import ManualVitalsModal from './ManualVitalsModal';

export default function Dashboard({ user, onSignOut }) {
  // ── Connection State ──
  const [bleConnected, setBleConnected] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [deviceName, setDeviceName] = useState('');
  const [batteryLevel, setBatteryLevel] = useState(null);
  const [isPairing, setIsPairing] = useState(false);
  const [bleError, setBleError] = useState(null);
  const [showBluetoothModal, setShowBluetoothModal] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // ── Vitals State (Default normal baseline for immediate analysis) ──
  const [heartRate, setHeartRate] = useState(72);
  const [spo2, setSpo2] = useState(98);
  const [bloodPressure, setBloodPressure] = useState({ systolic: 120, diastolic: 80 });
  const [hrv, setHrv] = useState(45);
  const [ecgAnomaly, setEcgAnomaly] = useState(false);

  // ── Vitals History (for sparklines) ──
  const [hrHistory, setHrHistory] = useState([70, 72, 71, 74, 72]);
  const [spo2History, setSpo2History] = useState([98, 98, 99, 98, 98]);
  const [bpHistory, setBpHistory] = useState([118, 120, 119, 122, 120]);
  const [hrvHistory, setHrvHistory] = useState([42, 45, 44, 47, 45]);

  // ── Environment (from Backend Weather Service) ──
  const [environment, setEnvironment] = useState(null);

  // ── Risk Assessment (from Backend Gemini Engine) ──
  const [riskAssessment, setRiskAssessment] = useState(null);
  const [assessmentHistory, setAssessmentHistory] = useState([]);

  // ── Alert State ──
  const [activeAlert, setActiveAlert] = useState(null);
  const [alertCountdown, setAlertCountdown] = useState(60);

  const countdownRef = useRef(null);

  // ── WebSocket Connection to Backend ──
  useEffect(() => {
    wsService.on('connectionChange', ({ connected }) => {
      setWsConnected(connected);
    });

    wsService.on('risk_assessment', (assessment) => {
      setIsAnalyzing(false);
      setRiskAssessment(assessment);
      setAssessmentHistory((prev) => [
        { ...assessment, timestamp: assessment.timestamp || new Date().toISOString() },
        ...prev.slice(0, 49),
      ]);
    });

    wsService.on('environment_update', (env) => {
      setEnvironment(env);
    });

    wsService.on('alert_trigger', (alert) => {
      setActiveAlert(alert);
      setAlertCountdown(alert.escalation_deadline_seconds || 60);
      audioService.playEmergencyAlarm();
      AudioAlertService.showNotification(
        '⚠️ STROKE RISK CRITICAL',
        `Stroke probability: ${(alert.risk_assessment.stroke_probability * 100).toFixed(0)}% — Immediate attention required!`,
        { requireInteraction: true }
      );
    });

    wsService.on('alert_acknowledge', () => {
      setActiveAlert(null);
      audioService.stop();
    });

    // Connect
    wsService.connect().catch((err) => {
      console.warn('WebSocket connection notice:', err.message);
    });

    AudioAlertService.requestNotificationPermission();

    // Send user geolocation to backend
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          wsService.sendLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy_meters: pos.coords.accuracy,
            source: 'browser',
          });
        },
        () => console.warn('Geolocation denied — using fallback environment')
      );
    }

    return () => {
      wsService.disconnect();
      audioService.stop();
    };
  }, []);

  // ── Bluetooth Event Handlers (Optional live streaming) ──
  useEffect(() => {
    const unsubConn = bluetoothService.on('connectionChange', ({ connected, device }) => {
      setBleConnected(connected);
      setDeviceName(device || '');
      if (connected) {
        setShowBluetoothModal(false);
      } else {
        setBatteryLevel(null);
      }
    });

    const unsubBattery = bluetoothService.on('battery', ({ level }) => {
      setBatteryLevel(level);
    });

    const unsubHR = bluetoothService.on('heartRate', (data) => {
      setHeartRate(data.heartRate);
      setHrHistory((prev) => [...prev.slice(-59), data.heartRate]);

      if (data.hrv != null) {
        setHrv(data.hrv);
        setHrvHistory((prev) => [...prev.slice(-59), data.hrv]);
      } else if (data.rrInterval != null) {
        setHrv(Math.round(data.rrInterval));
        setHrvHistory((prev) => [...prev.slice(-59), Math.round(data.rrInterval)]);
      }

      wsService.sendVitals({
        heart_rate_bpm: data.heartRate,
        hrv_ms: data.hrv || data.rrInterval || null,
        rr_interval_ms: data.rrInterval || null,
        timestamp: data.timestamp || new Date().toISOString(),
      });
    });

    const unsubBP = bluetoothService.on('bloodPressure', (data) => {
      setBloodPressure({ systolic: data.systolic, diastolic: data.diastolic });
      setBpHistory((prev) => [...prev.slice(-59), data.systolic]);

      wsService.sendVitals({
        systolic_bp: Math.round(data.systolic),
        diastolic_bp: Math.round(data.diastolic),
        timestamp: data.timestamp || new Date().toISOString(),
      });
    });

    const unsubSpO2 = bluetoothService.on('spo2', (data) => {
      setSpo2(data.spo2);
      setSpo2History((prev) => [...prev.slice(-59), data.spo2]);

      wsService.sendVitals({
        spo2_percent: data.spo2,
        timestamp: data.timestamp || new Date().toISOString(),
      });
    });

    return () => {
      unsubConn();
      unsubBattery();
      unsubHR();
      unsubBP();
      unsubSpO2();
    };
  }, []);

  // ── Alert Countdown ──
  useEffect(() => {
    if (!activeAlert) {
      if (countdownRef.current) clearInterval(countdownRef.current);
      return;
    }

    countdownRef.current = setInterval(() => {
      setAlertCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(countdownRef.current);
  }, [activeAlert]);

  // ── Bluetooth Connection ──
  const handleBluetoothConnect = useCallback(async () => {
    setBleError(null);
    setIsPairing(true);
    try {
      await bluetoothService.requestDevice();
      await bluetoothService.connect();
    } catch (err) {
      console.error('BLE connection error:', err);
      setBleError(err.message || 'Failed to connect to smartwatch.');
    } finally {
      setIsPairing(false);
    }
  }, []);

  const handleBluetoothDisconnect = useCallback(() => {
    bluetoothService.disconnect();
    setBleConnected(false);
    setDeviceName('');
    setBatteryLevel(null);
  }, []);

  const handleAcknowledgeAlert = useCallback(() => {
    if (activeAlert) {
      wsService.acknowledgeAlert(activeAlert.alert_id);
      setActiveAlert(null);
      audioService.stop();
    }
  }, [activeAlert]);

  // ── Apply Input Vitals & Trigger AI Analysis ──
  const handleApplyVitals = useCallback((vitalsData, profileData) => {
    if (vitalsData.heart_rate_bpm != null) {
      setHeartRate(vitalsData.heart_rate_bpm);
      setHrHistory((prev) => [...prev.slice(-59), vitalsData.heart_rate_bpm]);
    }
    if (vitalsData.systolic_bp != null && vitalsData.diastolic_bp != null) {
      setBloodPressure({ systolic: vitalsData.systolic_bp, diastolic: vitalsData.diastolic_bp });
      setBpHistory((prev) => [...prev.slice(-59), vitalsData.systolic_bp]);
    }
    if (vitalsData.spo2_percent != null) {
      setSpo2(vitalsData.spo2_percent);
      setSpo2History((prev) => [...prev.slice(-59), vitalsData.spo2_percent]);
    }
    if (vitalsData.hrv_ms != null) {
      setHrv(vitalsData.hrv_ms);
      setHrvHistory((prev) => [...prev.slice(-59), vitalsData.hrv_ms]);
    }
    if (vitalsData.ecg_anomaly != null) {
      setEcgAnomaly(vitalsData.ecg_anomaly);
    }

    // Send through WebSocket
    wsService.sendVitals(vitalsData);
    if (profileData) {
      wsService.updateProfile(profileData);
    }
  }, []);

  const handleRunAnalysis = useCallback(async (vitalsData, profileData) => {
    setIsAnalyzing(true);
    const vitals = vitalsData || {
      heart_rate_bpm: heartRate,
      systolic_bp: bloodPressure?.systolic,
      diastolic_bp: bloodPressure?.diastolic,
      spo2_percent: spo2,
      hrv_ms: hrv,
      ecg_anomaly: ecgAnomaly,
      timestamp: new Date().toISOString(),
    };

    try {
      // Direct REST analysis call for immediate response
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vitals, profile: profileData }),
      });
      if (res.ok) {
        const assessment = await res.json();
        if (assessment && assessment.stroke_probability != null) {
          setRiskAssessment(assessment);
          setAssessmentHistory((prev) => [
            { ...assessment, timestamp: assessment.timestamp || new Date().toISOString() },
            ...prev.slice(0, 49),
          ]);
        }
      }
    } catch (err) {
      console.warn('REST analysis notice, relying on WebSocket:', err.message);
      wsService.forceInference();
    } finally {
      setIsAnalyzing(false);
    }
  }, [heartRate, bloodPressure, spo2, hrv, ecgAnomaly]);

  // Initial analysis on load if needed
  useEffect(() => {
    const timer = setTimeout(() => {
      handleRunAnalysis();
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="app">
      {/* ── Disclaimer Banner ── */}
      <div className="disclaimer">
        <span className="disclaimer__icon">⚠️</span>
        <strong>MEDICAL DISCLAIMER:</strong> This is an AI-assisted risk estimation tool and is{' '}
        <strong>NOT</strong> a certified medical device. It does not replace professional diagnosis.
        Always consult healthcare professionals for medical decisions.
      </div>

      {/* ── Header ── */}
      <header className="header">
        <div className="header__brand">
          <div className="header__logo">🧠</div>
          <div>
            <div className="header__title">StrokeGuard AI</div>
            <div className="header__subtitle">Real-Time Cerebrovascular Risk Monitor</div>
          </div>
        </div>

        <div className="header__status">
          {/* Server Status */}
          <div className={`status-badge ${wsConnected ? 'status-badge--connected' : 'status-badge--disconnected'}`}>
            <span className={`status-dot ${wsConnected ? 'status-dot--green' : 'status-dot--red'}`} />
            {wsConnected ? 'Server Online' : 'Connecting to Server…'}
          </div>

          {/* Watch Status (Optional) */}
          <div className={`status-badge ${bleConnected ? 'status-badge--connected' : 'status-badge--disconnected'}`}>
            <span className={`status-dot ${bleConnected ? 'status-dot--green' : 'status-dot--yellow'}`} />
            {bleConnected
              ? `⌚ ${deviceName || 'Watch'} ${batteryLevel != null ? `(${batteryLevel}%)` : ''}`
              : '⌚ Watch Optional'}
          </div>

          {bleConnected ? (
            <button
              className="btn btn--ghost btn--sm"
              onClick={handleBluetoothDisconnect}
              style={{ fontSize: '0.75rem', borderColor: 'rgba(239,68,68,0.3)', color: 'var(--risk-critical)' }}
            >
              Disconnect Watch
            </button>
          ) : (
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => setShowBluetoothModal(true)}
              style={{ fontSize: '0.75rem' }}
            >
              🔗 Pair Watch
            </button>
          )}

          <button
            className="btn btn--primary btn--sm"
            onClick={() => handleRunAnalysis()}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? '⏳ Analyzing…' : '🔍 Analyze Now'}
          </button>

          {onSignOut && (
            <button
              className="btn btn--ghost btn--sm"
              onClick={onSignOut}
              title={user?.email ? `Signed in as ${user.email}` : 'Sign out'}
              style={{ fontSize: '0.75rem' }}
            >
              Sign Out
            </button>
          )}
        </div>
      </header>

      {/* ── Dashboard Grid ── */}
      <main className="dashboard">
        {/* Risk Assessment Section */}
        <div className="dashboard__risk-section">
          <RiskGauge assessment={riskAssessment} />
        </div>

        {/* Vital Signs & Input Controls (Always visible, no watch required!) */}
        <div className="dashboard__vitals">
          <VitalsInputPanel
            currentVitals={{
              heartRate,
              bloodPressure,
              spo2,
              hrv,
              ecgAnomaly,
            }}
            onApplyVitals={handleApplyVitals}
            onAnalyze={handleRunAnalysis}
            isAnalyzing={isAnalyzing}
            onOpenBluetooth={() => setShowBluetoothModal(true)}
            bleConnected={bleConnected}
            deviceName={deviceName}
          />

          <VitalSigns
            heartRate={heartRate}
            spo2={spo2}
            bloodPressure={bloodPressure}
            hrv={hrv}
            ecgAnomaly={ecgAnomaly}
            hrHistory={hrHistory}
            spo2History={spo2History}
            bpHistory={bpHistory}
            hrvHistory={hrvHistory}
            onOpenManualEntry={() => setShowManualModal(true)}
          />
        </div>

        {/* Sidebar */}
        <div className="dashboard__sidebar">
          <EnvironmentPanel data={environment} />
          <EmergencyContacts />
        </div>

        {/* Timeline */}
        <div className="dashboard__timeline">
          <Timeline history={assessmentHistory} />
        </div>
      </main>

      {/* ── Bluetooth Pairing Modal (Optional) ── */}
      {showBluetoothModal && (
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
          <div style={{ position: 'relative', width: '100%', maxWidth: '640px' }}>
            <button
              onClick={() => setShowBluetoothModal(false)}
              style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                zIndex: 10,
                background: 'var(--bg-surface-soft)',
                border: '1px solid var(--border-glow)',
                color: 'var(--text-primary)',
                borderRadius: '50%',
                width: '34px',
                height: '34px',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: 700,
              }}
            >
              ✕
            </button>
            <BluetoothConnect
              onConnect={handleBluetoothConnect}
              isAvailable={BluetoothService.isAvailable()}
              isPairing={isPairing}
              error={bleError}
              onClearError={() => setBleError(null)}
            />
          </div>
        </div>
      )}

      {/* ── Manual Vitals Modal ── */}
      <ManualVitalsModal
        isOpen={showManualModal}
        onClose={() => setShowManualModal(false)}
        onSubmit={handleApplyVitals}
        currentHR={heartRate}
      />

      {/* ── Alert Overlay ── */}
      {activeAlert && (
        <AlertOverlay
          alert={activeAlert}
          countdown={alertCountdown}
          onAcknowledge={handleAcknowledgeAlert}
        />
      )}
    </div>
  );
}
