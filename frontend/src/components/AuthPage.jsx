import { useState } from 'react';

const USERS_STORAGE_KEY = 'strokeguard_users';

function loadStoredUsers() {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveStoredUsers(users) {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

/**
 * AuthPage — Sign-In / Sign-Up screen (Routes `/signin` and `/login`)
 */
export default function AuthPage({ onAuthSuccess, onNavigateBack }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    const users = loadStoredUsers();

    if (mode === 'signup') {
      const trimmedName = fullName.trim();
      if (!trimmedName) {
        setError('Please enter your full name.');
        return;
      }

      if (users.some((u) => u.email === trimmedEmail)) {
        setError('An account with this email already exists. Please sign in instead.');
        return;
      }

      const newUser = {
        name: trimmedName,
        email: trimmedEmail,
        password,
        createdAt: new Date().toISOString(),
      };
      saveStoredUsers([...users, newUser]);
      onAuthSuccess({ name: newUser.name, email: newUser.email });
      return;
    }

    // Sign-in mode
    const matched = users.find((u) => u.email === trimmedEmail);
    if (!matched) {
      setError('No account found for this email. Switch to Sign Up to create one.');
      return;
    }

    if (matched.password !== password) {
      setError('Incorrect password. Please try again.');
      return;
    }

    onAuthSuccess({ name: matched.name, email: matched.email });
  };

  return (
    <div className="app auth-page">
      <div className="disclaimer">
        <span className="disclaimer__icon">⚠️</span>
        <strong>MEDICAL DISCLAIMER:</strong> StrokeGuard AI is an AI-assisted risk estimation tool and is{' '}
        <strong>NOT</strong> a certified medical device.
      </div>

      <main className="auth-page__main">
        <div className="card auth-card">
          <button
            type="button"
            className="auth-card__back"
            onClick={onNavigateBack}
          >
            ← Back to Overview
          </button>

          <div className="auth-card__header">
            <div className="header__logo" style={{ margin: '0 auto 0.85rem' }}>🧠</div>
            <h1 className="auth-card__title">
              {mode === 'signin' ? 'Sign In to StrokeGuard AI' : 'Create Your Account'}
            </h1>
            <p className="auth-card__subtitle">
              {mode === 'signin'
                ? 'Access the real-time cerebrovascular risk monitor and AI assessment timeline.'
                : 'Register to monitor live biometrics and receive Gemini AI stroke risk insights.'}
            </p>
          </div>

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              className={`auth-tabs__btn ${mode === 'signin' ? 'auth-tabs__btn--active' : ''}`}
              onClick={() => handleModeSwitch('signin')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`auth-tabs__btn ${mode === 'signup' ? 'auth-tabs__btn--active' : ''}`}
              onClick={() => handleModeSwitch('signup')}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'signup' && (
              <div className="auth-field">
                <label htmlFor="auth-name" className="auth-field__label">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  className="auth-field__input"
                  placeholder="Dr. Alex Morgan"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="auth-email" className="auth-field__label">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                className="auth-field__input"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="auth-password" className="auth-field__label">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                className="auth-field__input"
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn--primary btn--lg auth-form__submit">
              {mode === 'signin' ? 'Sign In to Monitor →' : 'Create Account & Continue →'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
