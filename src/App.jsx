import { useEffect, useState } from 'react';
import RoomAvailabilityPage from './pages/RoomAvailabilityPage.jsx';
import RoutineInputterPage from './pages/RoutineInputterPage.jsx';

export default function App() {
  const [activePage, setActivePage] = useState('home'); // 'home' | 'inputter'
  const [theme, setTheme] = useState(
    () => localStorage.getItem('sat-room-theme') || 'dark'
  );
  const [customEntries, setCustomEntries] = useState([]);
  const [dbStatus, setDbStatus] = useState('loading'); // 'loading' | 'connected' | 'error'

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sat-room-theme', theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    async function loadFromNeon() {
      try {
        const res = await fetch('/api/entries');
        if (!res.ok) throw new Error('Failed to fetch entries from NeonDB');
        const rows = await res.json();
        if (!cancelled && Array.isArray(rows)) {
          setCustomEntries(rows);
          setDbStatus('connected');
        }
      } catch {
        if (!cancelled) setDbStatus('error');
      }
    }
    loadFromNeon();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreateEntry(entry) {
    const res = await fetch('/api/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    if (!res.ok) throw new Error('Failed to save entry to NeonDB');
    const saved = await res.json();
    setCustomEntries((prev) => [...prev, saved]);
  }

  async function handleUpdateEntry(updated) {
    const res = await fetch(`/api/entries/${encodeURIComponent(updated.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    if (!res.ok) throw new Error('Failed to update entry in NeonDB');
    const saved = await res.json();
    setCustomEntries((prev) =>
      prev.map((item) => (item.id === saved.id ? saved : item))
    );
  }

  async function handleDeleteEntry(id) {
    const res = await fetch(`/api/entries/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete entry from NeonDB');
    setCustomEntries((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleClearEntries() {
    const res = await fetch('/api/entries', { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to clear entries in NeonDB');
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
