import { useEffect, useState } from 'react';
import RoomAvailabilityPage from './pages/RoomAvailabilityPage.jsx';
import RoutineInputterPage from './pages/RoutineInputterPage.jsx';

const ADMIN_TOKEN_KEY = 'routine_admin_token';

export default function App() {
  const [activePage, setActivePage] = useState('home'); // 'home' | 'inputter'
  const [theme, setTheme] = useState(
    () => localStorage.getItem('sat-room-theme') || 'dark'
  );
  const [customEntries, setCustomEntries] = useState([]);
  const [dbStatus, setDbStatus] = useState('loading'); // 'loading' | 'connected' | 'error'
  const [adminToken, setAdminToken] = useState(
    () => localStorage.getItem(ADMIN_TOKEN_KEY) || ''
  );
  const [adminUser, setAdminUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('sat-room-theme', theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    async function loadInitialData() {
      try {
        const entriesRes = await fetch('/api/entries');
        if (!entriesRes.ok) throw new Error('Failed to fetch entries from NeonDB');
        const rows = await entriesRes.json();
        if (!cancelled && Array.isArray(rows)) {
          setCustomEntries(rows);
          setDbStatus('connected');
        }
      } catch {
        if (!cancelled) setDbStatus('error');
      }

      if (adminToken) {
        try {
          const meRes = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${adminToken}` },
          });
          const me = await meRes.json();
          if (!cancelled) {
            if (me.authenticated) {
              setAdminUser(me.username);
            } else {
              localStorage.removeItem(ADMIN_TOKEN_KEY);
              setAdminToken('');
              setAdminUser(null);
            }
          }
        } catch {
          if (!cancelled) setAdminUser(null);
        }
      }
      if (!cancelled) setAuthChecking(false);
    }

    loadInitialData();
    return () => {
      cancelled = true;
    };
  }, [adminToken]);

  async function handleLogin(username, password) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Invalid credentials.');
    }
    localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
    setAdminToken(data.token);
    setAdminUser(data.username);
  }

  async function handleLogout() {
    if (adminToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdminToken('');
    setAdminUser(null);
  }

  function authHeaders() {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };
  }

  async function handleCreateEntry(entry) {
    const res = await fetch('/api/entries', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(entry),
    });
    if (res.status === 401) {
      handleLogout();
      throw new Error('Session expired. Please log in again.');
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to save entry to NeonDB');
    }
    const saved = await res.json();
    setCustomEntries((prev) => [...prev, saved]);
  }

  async function handleUpdateEntry(updated) {
    const res = await fetch(`/api/entries/${encodeURIComponent(updated.id)}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(updated),
    });
    if (res.status === 401) {
      handleLogout();
      throw new Error('Session expired. Please log in again.');
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to update entry in NeonDB');
    }
    const saved = await res.json();
    setCustomEntries((prev) =>
      prev.map((item) => (item.id === saved.id ? saved : item))
    );
  }

  async function handleDeleteEntry(id) {
    const res = await fetch(`/api/entries/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.status === 401) {
      handleLogout();
      return;
    }
    if (!res.ok) return;
    setCustomEntries((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleClearEntries() {
    const res = await fetch('/api/entries', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.status === 401) {
      handleLogout();
      return;
    }
    if (!res.ok) return;
    setCustomEntries([]);
  }

  if (activePage === 'inputter') {
    return (
      <RoutineInputterPage
        entries={customEntries}
        onCreateEntry={handleCreateEntry}
        onUpdateEntry={handleUpdateEntry}
        onDeleteEntry={handleDeleteEntry}
        onClearEntries={handleClearEntries}
        dbStatus={dbStatus}
        adminUser={adminUser}
        authChecking={authChecking}
        onLogin={handleLogin}
        onLogout={handleLogout}
        theme={theme}
        setTheme={setTheme}
        activePage={activePage}
        setActivePage={setActivePage}
      />
    );
  }

  return (
    <RoomAvailabilityPage
      customEntries={customEntries}
      theme={theme}
      setTheme={setTheme}
      activePage={activePage}
      setActivePage={setActivePage}
    />
  );
}
