import { useState } from 'react';

export default function AdminLoginPanel({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onLogin(trimmedUser, password);
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="ri-login-wrap">
      <section className="ri-card ri-login-card" aria-label="Admin Login">
        <div className="ri-login-head">
          <div className="ri-login-icon" aria-hidden="true">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h2>Admin Login Required</h2>
          <p className="ri-hint">
            Sign in with your NeonDB admin account to add, edit, or delete routine entries.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="ri-form-group">
            <label htmlFor="adminUsername">Username</label>
            <input
              id="adminUsername"
              type="text"
              placeholder="admin"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError('');
              }}
              autoComplete="username"
              autoFocus
            />
          </div>

          <div className="ri-form-group">
            <label htmlFor="adminPassword">Password</label>
            <input
              id="adminPassword"
              type="password"
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              autoComplete="current-password"
            />
          </div>

          {error && (
            <p className="ri-form-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="ri-btn-primary" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In as Admin'}
          </button>
        </form>

        <p className="ri-login-note">
          Default seeded credentials: <code>admin</code> / <code>admin123</code> (configurable via{' '}
          <code>ADMIN_USERNAME</code> &amp; <code>ADMIN_PASSWORD</code> in <code>.env</code>).
        </p>
      </section>
    </div>
  );
}

