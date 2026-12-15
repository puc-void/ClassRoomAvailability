import { CalendarCheck, LogOut, Moon, Sun } from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';

export default function AppNavbar({
  title,
  subtitle,
  activePage,
  setActivePage,
  customCount = 0,
  theme,
  setTheme,
  adminUser,
  onLogout,
  rightSlot,
}) {
  return (
    <header className="mb-6 rounded-xl border border-border bg-card/90 px-4 py-3 shadow-xs backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Brand & Title */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
            <CalendarCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold tracking-tight truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
            )}
          </div>
        </div>

        {/* Center: Segmented Navigation */}
        <nav
          className="inline-flex items-center rounded-lg border border-border bg-muted p-1 gap-1"
          aria-label="Main navigation"
        >
          <button
            type="button"
            className={`page-nav-btn inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
              activePage === 'home'
                ? 'bg-background text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            onClick={() => setActivePage('home')}
          >
            Room Availability
          </button>
          <button
            type="button"
            className={`page-nav-btn inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
              activePage === 'inputter'
                ? 'bg-background text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            onClick={() => setActivePage('inputter')}
          >
            Routine Inputter
            {customCount > 0 && (
              <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                {customCount}
              </Badge>
            )}
          </button>
        </nav>

        {/* Right: Controls, Admin, Theme */}
        <div className="flex items-center gap-2 flex-wrap">
          {rightSlot}

          {adminUser && activePage === 'inputter' && (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/60 pl-2.5 pr-1 py-1">
              <span className="text-xs font-medium text-foreground">{adminUser}</span>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="h-6 px-2 text-muted-foreground hover:text-destructive"
                onClick={onLogout}
              >
                <LogOut className="h-3.5 w-3.5" />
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
