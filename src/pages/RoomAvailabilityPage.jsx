import { useMemo, useState } from 'react';
import {
  Building2,
  Clock,
  FlaskConical,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  DAYS_OF_WEEK,
  DEFAULT_DAY,
  QUICK_SLOTS,
  ROUTINES_BY_DAY,
} from '../data/routineData.js';
import {
  DAY_END_MIN,
  DAY_START_MIN,
  buildRoomsForDay,
  getOccupyingClasses,
  toMinutes,
} from '../utils/schedule.js';
import AppNavbar from '../components/AppNavbar.jsx';
import RoomCard from '../components/RoomCard.jsx';
import TimelineMatrix from '../components/TimelineMatrix.jsx';
import RoomModal from '../components/RoomModal.jsx';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Select } from '../components/ui/select';
import { Skeleton } from '../components/ui/skeleton';

export default function RoomAvailabilityPage({
  customEntries = [],
  dbStatus,
  onRetryLoad,
  theme,
  setTheme,
  activePage,
  setActivePage,
}) {
  const [selectedDay, setSelectedDay] = useState(DEFAULT_DAY);
  const [view, setView] = useState('cards');
  const [timeMode, setTimeMode] = useState('point');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:30');
  const [roomType, setRoomType] = useState('all');
  const [status, setStatus] = useState('all');
  const [floor, setFloor] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedRoom, setSelectedRoom] = useState(null);

  const startMin = toMinutes(startTime);
  const endMin = toMinutes(endTime);

  const dayRooms = useMemo(
    () => buildRoomsForDay(selectedDay, customEntries),
    [selectedDay, customEntries]
  );

  const dayClassCount =
    (ROUTINES_BY_DAY[selectedDay] || []).length +
    customEntries.filter((entry) => entry.day === selectedDay).length;

  const evaluated = useMemo(
    () =>
      dayRooms.map((room) => {
        const occupying = getOccupyingClasses(room, timeMode, startMin, endMin);
        return {
          ...room,
          occupying,
          isAvailable: occupying.length === 0,
        };
      }),
    [dayRooms, timeMode, startMin, endMin]
  );

  const floors = useMemo(() => {
    const set = new Set();
    for (const r of dayRooms) {
      if (r.floor > 0) set.add(r.floor);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [dayRooms]);

  const baseFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return evaluated.filter((room) => {
      if (roomType !== 'all' && room.type !== roomType) return false;
      if (floor !== 'all' && String(room.floor) !== floor) return false;
      if (q) {
        const roomMatch =
          room.id.toLowerCase().includes(q) ||
          room.label.toLowerCase().includes(q);
        const classMatch = room.classes.some(
          (c) =>
            c.course.toLowerCase().includes(q) ||
            c.teacher.toLowerCase().includes(q) ||
            c.section.toLowerCase().includes(q)
        );
        if (!roomMatch && !classMatch) return false;
      }
      return true;
    });
  }, [evaluated, roomType, floor, search]);

  const availableCount = baseFiltered.filter((r) => r.isAvailable).length;
  const occupiedCount = baseFiltered.length - availableCount;
  const freeLabsCount = evaluated.filter(
    (r) =>
      r.type === 'lab' &&
      r.isAvailable &&
      (floor === 'all' || String(r.floor) === floor)
  ).length;

  const finalRooms = useMemo(() => {
    return baseFiltered
      .filter((room) => {
        if (status === 'available') return room.isAvailable;
        if (status === 'occupied') return !room.isAvailable;
        return true;
      })
      .sort((a, b) => {
        if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1;
        return a.num - b.num;
      });
  }, [baseFiltered, status]);

  const handleStartTimeChange = (val) => {
    if (!val) return;
    setStartTime(val);
    const sMin = toMinutes(val);
    if (toMinutes(endTime) <= sMin) {
      const nextEnd = Math.min(DAY_END_MIN, sMin + 90);
      setEndTime(
        `${String(Math.floor(nextEnd / 60)).padStart(2, '0')}:${String(
          nextEnd % 60
        ).padStart(2, '0')}`
      );
    }
  };

  const handleSetNow = () => {
    const now = new Date();
    let mins = now.getHours() * 60 + now.getMinutes();
    if (mins < DAY_START_MIN || mins >= DAY_END_MIN) {
      mins = DAY_START_MIN;
    }
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    setStartTime(`${hh}:${mm}`);
    setTimeMode('point');
  };

  const resetFilters = () => {
    setRoomType('all');
    setStatus('all');
    setFloor('all');
    setSearch('');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-4 pb-12">
      <AppNavbar
        title={`${selectedDay} Room Availability`}
        subtitle={`${dayRooms.length} Rooms · ${dayClassCount} Classes`}
        activePage={activePage}
        setActivePage={setActivePage}
        customCount={customEntries.length}
        dbStatus={dbStatus}
        theme={theme}
        setTheme={setTheme}
        rightSlot={
          <div
            className="inline-flex rounded-xl border border-border bg-muted p-1 gap-1"
            role="group"
            aria-label="View mode"
          >
            <Button
              type="button"
              variant={view === 'cards' ? 'secondary' : 'ghost'}
              size="sm"
              className={
                view === 'cards' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
              }
              onClick={() => setView('cards')}
            >
              Cards
            </Button>
            <Button
              type="button"
              variant={view === 'timeline' ? 'secondary' : 'ghost'}
              size="sm"
              className={
                view === 'timeline'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground'
              }
              onClick={() => setView('timeline')}
            >
              Timeline
            </Button>
          </div>
        }
      />

      {/* Fallback Error Banner */}
      {dbStatus === 'error' && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-400">
          <span>Could not load routine data from database.</span>
          <Button type="button" variant="outline" size="sm" onClick={onRetryLoad}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      )}

      {/* Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <Card className="p-4">
          <p className="text-xs font-medium text-muted-foreground">Total Rooms</p>
          <p className="text-2xl font-bold mt-1">{baseFiltered.length}</p>
        </Card>
        <Card className="p-4 border-emerald-500/25 bg-emerald-500/5">
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Available Now
          </p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {availableCount}
          </p>
        </Card>
        <Card className="p-4 border-rose-500/25 bg-rose-500/5">
          <p className="text-xs font-medium text-rose-700 dark:text-rose-400">
            Occupied Now
          </p>
          <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">
            {occupiedCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <FlaskConical className="h-3.5 w-3.5 text-violet-500" />
            Free Labs
          </p>
          <p className="text-2xl font-bold mt-1">{freeLabsCount}</p>
        </Card>
      </section>

      {/* Filters Card */}
      <Card className="p-4 sm:p-5 mb-6 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-40 space-y-1.5">
            <label htmlFor="homeDaySelect" className="text-xs font-medium text-muted-foreground">
              Day
            </label>
            <Select
              id="homeDaySelect"
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
            >
              {DAYS_OF_WEEK.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground block">Mode</span>
            <div className="inline-flex rounded-lg border border-border bg-muted p-1 gap-1">
              <Button
                type="button"
                variant={timeMode === 'point' ? 'secondary' : 'ghost'}
                size="sm"
                className={
                  timeMode === 'point'
                    ? 'bg-card text-foreground shadow-2xs'
                    : 'text-muted-foreground'
                }
                onClick={() => setTimeMode('point')}
              >
                Exact Time
              </Button>
              <Button
                type="button"
                variant={timeMode === 'range' ? 'secondary' : 'ghost'}
                size="sm"
                className={
                  timeMode === 'range'
                    ? 'bg-card text-foreground shadow-2xs'
                    : 'text-muted-foreground'
                }
                onClick={() => setTimeMode('range')}
              >
                Time Range
              </Button>
            </div>
          </div>

          <div className="w-36 space-y-1.5">
            <label htmlFor="homeStartTime" className="text-xs font-medium text-muted-foreground">
              {timeMode === 'point' ? 'At Time' : 'From'}
            </label>
            <Input
              id="homeStartTime"
              type="time"
              value={startTime}
              onChange={(e) => handleStartTimeChange(e.target.value)}
            />
          </div>

          {timeMode === 'range' && (
            <div className="w-36 space-y-1.5">
              <label htmlFor="homeEndTime" className="text-xs font-medium text-muted-foreground">
                To
              </label>
              <Input
                id="homeEndTime"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          )}

          <Button type="button" variant="outline" onClick={handleSetNow}>
            <Clock className="h-4 w-4" />
            Now
          </Button>
        </div>

        {/* Quick Time Slots */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Slots:</span>
          {QUICK_SLOTS.map((slot) => {
            const active =
              timeMode === 'range' && startTime === slot.start && endTime === slot.end;
            return (
              <Button
                key={slot.label}
                type="button"
                variant={active ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setTimeMode('range');
                  setStartTime(slot.start);
                  setEndTime(slot.end);
                }}
              >
                {slot.label}
              </Button>
            );
          })}
        </div>

        {/* Secondary Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-border">
          <div className="relative">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              placeholder="Search room, course, teacher..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <Select value={roomType} onChange={(e) => setRoomType(e.target.value)}>
            <option value="all">All Types</option>
            <option value="classroom">Classrooms</option>
            <option value="lab">Labs</option>
          </Select>

          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All Status</option>
            <option value="available">Available Only</option>
            <option value="occupied">Occupied Only</option>
          </Select>

          <div className="flex gap-2">
            <Select value={floor} onChange={(e) => setFloor(e.target.value)}>
              <option value="all">All Floors</option>
              {floors.map((f) => (
                <option key={f} value={String(f)}>
                  Floor {f}
                </option>
              ))}
            </Select>
            {(roomType !== 'all' || status !== 'all' || floor !== 'all' || search) && (
              <Button type="button" variant="outline" onClick={resetFilters} title="Reset filters">
                <RotateCcw className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Main Content with Skeleton Fallback */}
      {dbStatus === 'loading' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Card key={idx} className="p-4 space-y-3">
              <div className="flex justify-between">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-16" />
              </div>
              <Skeleton className="h-14 w-full" />
            </Card>
          ))}
        </div>
      ) : finalRooms.length === 0 ? (
        <Card className="py-16 px-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground mb-3">
            <Building2 className="h-6 w-6" />
          </div>
          <p className="text-base font-semibold">
            {dayRooms.length === 0 ? 'No rooms scheduled yet' : 'No matching rooms'}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {dayRooms.length === 0
              ? 'Add classes in the Admin Panel to populate room availability.'
              : 'Try adjusting your filters.'}
          </p>
          {dayRooms.length > 0 && (
            <Button type="button" variant="outline" className="mt-4" onClick={resetFilters}>
              Reset Filters
            </Button>
          )}
        </Card>
      ) : view === 'cards' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {finalRooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              referenceMin={startMin}
              onSelect={setSelectedRoom}
            />
          ))}
        </div>
      ) : (
        <TimelineMatrix
          rooms={finalRooms}
          timeMode={timeMode}
          startMin={startMin}
          endMin={endMin}
          onSelectRoom={setSelectedRoom}
        />
      )}

      <RoomModal room={selectedRoom} onClose={() => setSelectedRoom(null)} />
    </div>
  );
}
