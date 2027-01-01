import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MessageSquareText,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import BrandLogo from './BrandLogo.jsx';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthScreen({ theme, onToggleTheme }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === 'register';

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccessMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (isRegister && !trimmedName) {
      setError('Please enter your full name.');
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < (isRegister ? 5 : 1)) {
      setError(
        isRegister
          ? 'Password must be at least 5 characters long.'
          : 'Please enter your password.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ name: trimmedName, email: trimmedEmail, password });
        setMode('login');
        setName('');
        setPassword('');
        setShowPassword(false);
        setSuccessMessage('Account created! Please sign in to open Sah Bot.');
      } else {
        await login({ email: trimmedEmail, password });
      }
    } catch (err) {
      setError(err?.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <button
        type="button"
        className="icon-btn auth-theme-toggle"
        onClick={onToggleTheme}
        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className="auth-layout">
        <aside className="auth-showcase" aria-hidden="true">
          <div className="auth-showcase-brand">
            <BrandLogo size={40} />
            <div>
              <span className="auth-brand-title">Sah Bot</span>
              <span className="auth-brand-sub">AI Workspace</span>
            </div>
          </div>

          <h1 className="auth-hero-heading">
            Think faster with your personal AI assistant.
          </h1>
          <p className="auth-hero-copy">
            Stream intelligent answers in real time, keep every conversation
            organized, and pick up right where you left off.
          </p>

          <div className="auth-features">
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <Zap size={17} />
              </div>
              <div>
                <h3>Real-time streaming</h3>
                <p>Instant token-by-token responses powered by Gemini.</p>
              </div>
            </div>
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <MessageSquareText size={17} />
              </div>
              <div>
                <h3>Saved chat history</h3>
                <p>Search and revisit all your past conversations anytime.</p>
              </div>
            </div>
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <ShieldCheck size={17} />
              </div>
              <div>
                <h3>Private sessions</h3>
                <p>Protected with HTTP-only cookie authentication.</p>
              </div>
            </div>
          </div>

          <div className="auth-showcase-glow" />
        </aside>

        <main className="auth-card-wrap">
          <div className="auth-card">
            <div className="auth-card-mobile-brand">
              <BrandLogo size={34} />
              <span>Sah Bot</span>
            </div>

            <div className="auth-header">
              <div className="auth-pill">
                <Sparkles size={13} />
                <span>Powered by Gemini</span>
              </div>
              <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
              <p>
                {isRegister
                  ? 'Start chatting with Sah Bot in seconds.'
                  : 'Sign in to continue your conversations.'}
              </p>
            </div>

            <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={!isRegister}
                className={`auth-tab ${!isRegister ? 'active' : ''}`}
                onClick={() => switchMode('login')}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isRegister}
                className={`auth-tab ${isRegister ? 'active' : ''}`}
                onClick={() => switchMode('register')}
              >
                Create account
              </button>
            </div>

            {successMessage && (
              <div className="alert-banner alert-success" role="status">
                <CheckCircle2 size={16} />
                <span>{successMessage}</span>
              </div>
            )}

            {error && (
              <div className="alert-banner alert-error" role="alert">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {isRegister && (
                <div className="form-field">
                  <label htmlFor="auth-name">Full name</label>
                  <input
                    id="auth-name"
                    type="text"
                    placeholder="Alex Sharma"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>
              )}

              <div className="form-field">
                <label htmlFor="auth-email">Email address</label>
                <input
                  id="auth-email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="auth-password">Password</label>
                <div className="password-wrap">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={isRegister ? 'At least 5 characters' : 'Enter your password'}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="primary-btn auth-submit"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={17} className="spin" />
                    <span>{isRegister ? 'Creating account…' : 'Signing in…'}</span>
                  </>
                ) : (
                  <>
                    <span>{isRegister ? 'Create account' : 'Sign in'}</span>
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>

            <p className="auth-switch-copy">
              {isRegister ? 'Already have an account?' : "Don't have an account yet?"}{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => switchMode(isRegister ? 'login' : 'register')}
              >
                {isRegister ? 'Sign in' : 'Create one'}
              </button>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
