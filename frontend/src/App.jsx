import { useState, useEffect, useCallback } from 'react';
import LandingPage from './components/LandingPage';
import AuthPage from './components/AuthPage';
import Dashboard from './components/Dashboard';

const SESSION_STORAGE_KEY = 'strokeguard_session';

function readStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function normalizePath(pathname) {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '') || '/';
}

export default function App() {
  const [user, setUser] = useState(() => readStoredSession());
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));

  const navigate = useCallback((targetPath, { replace = false } = {}) => {
    const normalized = normalizePath(targetPath);
    if (normalizePath(window.location.pathname) !== normalized) {
      if (replace) {
        window.history.replaceState(null, '', normalized);
      } else {
        window.history.pushState(null, '', normalized);
      }
    }
    setPath(normalized);
  }, []);

  // Sync browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      setPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Enforce route guards
  useEffect(() => {
    const isAuthRoute = path === '/signin' || path === '/login';
    const isLandingRoute = path === '/';

    if (!user && !isLandingRoute && !isAuthRoute) {
      // Unauthenticated user attempting to access a protected route -> redirect to Sign-In
      navigate('/signin', { replace: true });
    } else if (user && isAuthRoute) {
      // Authenticated user on Sign-In/Login -> redirect to Main Application
      navigate('/dashboard', { replace: true });
    }
  }, [user, path, navigate]);

  const handleAuthSuccess = useCallback((authenticatedUser) => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(authenticatedUser));
    setUser(authenticatedUser);
    navigate('/dashboard');
  }, [navigate]);

  const handleSignOut = useCallback(() => {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    setUser(null);
    navigate('/');
  }, [navigate]);

  // Step 1: Introduction Page (Default Route `/`)
  if (path === '/') {
    return (
      <LandingPage
        isAuthenticated={Boolean(user)}
        onNavigate={(target) => navigate(target)}
      />
    );
  }

  // Step 2: Sign-In / Sign-Up Page (`/signin` or `/login`)
  if (path === '/signin' || path === '/login') {
    if (user) {
      return <Dashboard user={user} onSignOut={handleSignOut} />;
    }
    return (
      <AuthPage
        onAuthSuccess={handleAuthSuccess}
        onNavigateBack={() => navigate('/')}
      />
    );
  }

  // Step 3: Main Application (Protected Route)
  if (!user) {
    return (
      <AuthPage
        onAuthSuccess={handleAuthSuccess}
        onNavigateBack={() => navigate('/')}
      />
    );
  }

  return <Dashboard user={user} onSignOut={handleSignOut} />;
}
