import { useState } from 'react';
import { CalendarDays, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';

export default function AdminLoginPanel({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setError('Enter username and password.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onLogin(trimmedUser, password);
    } catch (err) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex items-center justify-center py-10 px-4">
      <Card className="w-full max-w-3xl overflow-hidden border border-border shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left Creative Light Accent Panel */}
          <div className="flex flex-col justify-between bg-gradient-to-br from-indigo-50 via-sky-50 to-emerald-50 dark:from-indigo-950/50 dark:via-slate-900 dark:to-slate-900 p-7 border-b md:border-b-0 md:border-r border-border">
            <div className="space-y-3">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 dark:bg-card shadow-xs border border-border text-primary">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                Routine Portal
              </h2>
            </div>

            {/* Clean Visual Schedule Preview */}
            <div className="my-6 space-y-2.5">
              <div className="flex items-center justify-between rounded-xl bg-white/85 dark:bg-card/80 px-3.5 py-2.5 border border-border/80 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  <span className="text-xs font-semibold text-foreground">8:30 AM – 10:00 AM</span>
                </div>
                <span className="rounded-full bg-emerald-100 dark:bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  Available
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-white/85 dark:bg-card/80 px-3.5 py-2.5 border border-border/80 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs font-semibold text-foreground">10:00 AM – 11:30 AM</span>
                </div>
                <span className="rounded-full bg-rose-100 dark:bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                  Occupied
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Lock className="h-3.5 w-3.5" />
              <span>Admin access</span>
            </div>
          </div>

          {/* Right Sign-In Form */}
          <div className="p-7 sm:p-8 flex flex-col justify-center bg-card">
            <div className="mb-6">
              <h3 className="text-lg font-semibold tracking-tight text-foreground">
                Sign in
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="adminUsername" className="text-xs font-semibold text-muted-foreground">
                  Username
                </label>
                <Input
                  id="adminUsername"
                  type="text"
                  className="h-11"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (error) setError('');
                  }}
                  autoComplete="username"
                  autoFocus
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="adminPassword" className="text-xs font-semibold text-muted-foreground">
                  Password
                </label>
                <div className="relative">
                  <Input
                    id="adminPassword"
                    type={showPassword ? 'text' : 'password'}
                    className="h-11 pr-10"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                  role="alert"
                >
                  {error}
                </div>
              )}

              <Button type="submit" size="lg" className="w-full mt-2" disabled={submitting}>
                {submitting ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          </div>
        </div>
      </Card>
    </div>
  );
}
