import { CalendarCheck, LayoutGrid, LogOut, Moon, Shield, Sun } from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';

export default function AppNavbar({
  title,
  subtitle,
  activePage,
  setActivePage,
  customCount = 0,
  dbStatus,
  theme,
  setTheme,
  adminUser,
  onLogout,
  rightSlot,
}) {
  return (
    <header className="sticky top-3 z-30 mb-6 rounded-2xl border border-border bg-card/90 px-4 sm:px-5 py-3 shadow-sm backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Brand & Title */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-semibold tracking-tight truncate">
                {title}
              </h1>
              {dbStatus === 'connected' && (
                <span
                  className="inline-block h-2 w-2 rounded-full bg-emerald-500"
                  title="Connected to NeonDB"
                />
              )}
            </div>
            {subtitle && (
              <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
            )}
          </div>
        </div>

        {/* Center: Unique Docked Pill Navigation */}
        <nav
          className="inline-flex items-center rounded-xl border border-border bg-muted/80 p-1 gap-1"
          aria-label="Main navigation"
        >
          <button
            type="button"
            className={`page-nav-btn inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all cursor-pointer ${
              activePage === 'home'
                ? 'bg-card text-foreground shadow-xs border border-border/60'
                : 'text-muted-foreground hover:text-foreground hover:bg-card/40'
            }`}
            onClick={() => setActivePage('home')}
          >
            <LayoutGrid className="h-4 w-4" />
            <span>Room Availability</span>
          </button>
          <button
            type="button"
            className={`page-nav-btn inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all cursor-pointer ${
              activePage === 'inputter'
                ? 'bg-card text-foreground shadow-xs border border-border/60'
                : 'text-muted-foreground hover:text-foreground hover:bg-card/40'
            }`}
            onClick={() => setActivePage('inputter')}
          >
            <Shield className="h-4 w-4" />
            <span>Admin Panel</span>
            {customCount > 0 && (
              <Badge variant="secondary" className="px-2 py-0.5 text-xs">
                {customCount}
              </Badge>
            )}
          </button>
        </nav>

        {/* Right: Slot, Admin, Theme */}
        <div className="flex items-center gap-2 flex-wrap">
          {rightSlot}

          {adminUser && activePage === 'inputter' && (
            <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted/60 pl-3 pr-1.5 py-1">
              <span className="text-sm font-medium text-foreground">{adminUser}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 px-2.5 text-muted-foreground hover:text-destructive"
                onClick={onLogout}
              >
                <LogOut className="h-4 w-4" />
                Logout
              </Button>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            title="Toggle theme"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}
