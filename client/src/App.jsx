import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import BrandLogo from './components/BrandLogo.jsx';
import ChatWorkspace from './components/ChatWorkspace.jsx';

const THEME_STORAGE_KEY = 'sah_bot_theme';

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage errors
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: light)').matches
  ) {
    return 'light';
  }
  return 'dark';
}

function AppContent() {
  const { user, checkingAuth } = useAuth();
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  if (checkingAuth) {
    return (
      <div className="splash-screen">
        <div className="splash-logo">
          <BrandLogo size={52} />
        </div>
        <p className="splash-label">Loading Sah Bot…</p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen theme={theme} onToggleTheme={toggleTheme} />;
  }

  return <ChatWorkspace theme={theme} onToggleTheme={toggleTheme} />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
