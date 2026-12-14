import { useMemo, useState } from "react";
import {
  DAYS_OF_WEEK,
  DEFAULT_DAY,
  QUICK_SLOTS,
  ROUTINES_BY_DAY,
} from "../data/routineData.js";
import {
  DAY_END_MIN,
  DAY_START_MIN,
  buildRoomsForDay,
  formatTime12,
  getOccupyingClasses,
  toMinutes,
} from "../utils/schedule.js";
import RoomCard from "../components/RoomCard.jsx";
import TimelineMatrix from "../components/TimelineMatrix.jsx";
import RoomModal from "../components/RoomModal.jsx";

export default function RoomAvailabilityPage({
  customEntries = [],
  theme,
  setTheme,
  activePage,
  setActivePage,
}) {
  const [selectedDay, setSelectedDay] = useState(DEFAULT_DAY);
  const [view, setView] = useState("cards");
  const [timeMode, setTimeMode] = useState("point");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("11:30");
  const [roomType, setRoomType] = useState("all");
  const [status, setStatus] = useState("all");
  const [floor, setFloor] = useState("all");
  const [search, setSearch] = useState("");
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

  const counts = useMemo(
    () => ({
      all: dayRooms.length,
      classroom: dayRooms.filter((r) => r.type === "classroom").length,
      lab: dayRooms.filter((r) => r.type === "lab").length,
    }),
    [dayRooms]
  );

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

  const baseFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return evaluated.filter((room) => {
      if (roomType !== "all" && room.type !== roomType) return false;
      if (floor !== "all" && String(room.floor) !== floor) return false;
      if (q) {
        const roomMatch =
          room.id.toLowerCase().includes(q) ||
          room.label.toLowerCase().includes(q) ||
          (room.note && room.note.toLowerCase().includes(q));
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
      r.type === "lab" &&
      r.isAvailable &&
      (floor === "all" || String(r.floor) === floor)
  ).length;

  const finalRooms = useMemo(() => {
    return baseFiltered
      .filter((room) => {
        if (status === "available") return room.isAvailable;
        if (status === "occupied") return !room.isAvailable;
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
        `${String(Math.floor(nextEnd / 60)).padStart(2, "0")}:${String(
          nextEnd % 60
        ).padStart(2, "0")}`
      );
    }
  };

  const handleSetNow = () => {
    const now = new Date();
    let mins = now.getHours() * 60 + now.getMinutes();
    if (mins < DAY_START_MIN || mins >= DAY_END_MIN) {
      mins = DAY_START_MIN;
    }
    const hh = String(Math.floor(mins / 60)).padStart(2, "0");
    const mm = String(mins % 60).padStart(2, "0");
    setStartTime(`${hh}:${mm}`);
    setTimeMode("point");
  };

  const resetFilters = () => {
    setRoomType("all");
    setStatus("all");
    setFloor("all");
    setSearch("");
  };

  return (
    <div className="app-shell">
      {/* Top Header */}
      <header className="top-header">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
              <path d="M9 16l2 2 4-4" />
            </svg>
          </div>
          <div>
            <h1>{selectedDay} Classroom Availability</h1>
            <p className="subtitle">
              8:30 AM – 5:30 PM &middot; {dayRooms.length} Rooms &middot;{" "}
              {dayClassCount} Scheduled Classes
            </p>
          </div>
        </div>

        <div className="header-actions">
          <nav className="page-nav" aria-label="Primary pages">
            <button
              type="button"
              className={`page-nav-btn ${activePage === "home" ? "active" : ""}`}
              onClick={() => setActivePage("home")}
            >
              Room Availability
            </button>
            <button
              type="button"
              className={`page-nav-btn ${activePage === "inputter" ? "active" : ""}`}
              onClick={() => setActivePage("inputter")}
            >
              Routine Inputter
              {customEntries.length > 0 && (
                <span className="nav-badge">{customEntries.length}</span>
              )}
            </button>
          </nav>

          <div className="view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={`view-btn ${view === "cards" ? "active" : ""}`}
              onClick={() => setView("cards")}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
              Room Cards
            </button>
            <button
              type="button"
              className={`view-btn ${view === "timeline" ? "active" : ""}`}
              onClick={() => setView("timeline")}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
              Timeline Matrix
            </button>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            title="Toggle Light/Dark theme"
            aria-label="Toggle theme"
          >
            <svg
              className="sun-icon"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
            <svg
              className="moon-icon"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>
        </div>
      </header>

      {/* Controls Panel */}
      <section className="controls-panel" aria-label="Availability filters">
        {/* Day Selector Row */}
        <div className="control-row day-row">
          <span className="control-label">Day</span>
          <div className="segmented-control day-control" role="group" aria-label="Select routine day">
            {DAYS_OF_WEEK.map((day) => {
              const clsCount = (ROUTINES_BY_DAY[day] || []).length;
              return (
                <button
                  key={day}
                  type="button"
                  className={`seg-btn ${selectedDay === day ? "active" : ""}`}
                  onClick={() => {
                    setSelectedDay(day);
                    setSelectedRoom(null);
                  }}
                >
                  {day}
                  {clsCount > 0 && <span className="count-badge">{clsCount}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="control-row time-row">
          <div className="time-mode-wrap">
            <span className="control-label">Check Availability</span>
            <div
              className="segmented-control compact"
              role="group"
              aria-label="Time check mode"
            >
              <button
                type="button"
                className={`seg-btn ${timeMode === "point" ? "active" : ""}`}
                onClick={() => setTimeMode("point")}
              >
                At Time
              </button>
              <button
                type="button"
                className={`seg-btn ${timeMode === "range" ? "active" : ""}`}
                onClick={() => setTimeMode("range")}
              >
                Time Range
              </button>
            </div>
          </div>

          <div className="time-inputs">
            <div className="time-input-group">
              <label htmlFor="startTimeInput">
                {timeMode === "point" ? "Time" : "From"}
              </label>
              <input
                type="time"
                id="startTimeInput"
                value={startTime}
                min="08:30"
                max="17:30"
                onChange={(e) => handleStartTimeChange(e.target.value)}
              />
            </div>

            {timeMode === "range" && (
              <div className="time-input-group">
                <label htmlFor="endTimeInput">To</label>
                <input
                  type="time"
                  id="endTimeInput"
                  value={endTime}
                  min="08:30"
                  max="17:30"
                  onChange={(e) => e.target.value && setEndTime(e.target.value)}
                />
              </div>
            )}

            <button
              type="button"
              className="now-btn"
              onClick={handleSetNow}
              title="Set to current local time"
            >
              <span className="pulse-dot" />
              Now
            </button>
          </div>

          <div
            className="quick-slots"
            role="group"
            aria-label="Quick Saturday time slots"
          >
            {QUICK_SLOTS.map((slot) => {
              const isActive =
                slot.start === startTime &&
                (timeMode === "point" || slot.end === endTime);
              return (
                <button
                  key={slot.start}
                  type="button"
                  className={`slot-pill ${isActive ? "active" : ""}`}
                  onClick={() => {
                    setStartTime(slot.start);
                    setEndTime(slot.end);
                  }}
                >
                  {slot.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="control-row filter-row">
          {/* Lab & Classroom Selection Button */}
          <div className="filter-group">
            <span className="control-label">Room Type</span>
            <div
              className="segmented-control room-type-control"
              role="group"
              aria-label="Room type selection"
            >
              <button
                type="button"
                className={`seg-btn ${roomType === "all" ? "active" : ""}`}
                data-room-type="all"
                onClick={() => setRoomType("all")}
              >
                All Rooms <span className="count-badge">{counts.all}</span>
              </button>
              <button
                type="button"
                className={`seg-btn ${roomType === "classroom" ? "active" : ""}`}
                data-room-type="classroom"
                onClick={() => setRoomType("classroom")}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
                Classrooms{" "}
                <span className="count-badge">{counts.classroom}</span>
              </button>
              <button
                type="button"
                className={`seg-btn ${roomType === "lab" ? "active" : ""}`}
                data-room-type="lab"
                onClick={() => setRoomType("lab")}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="2" y="3" width="20" height="14" rx="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
                Lab Rooms <span className="count-badge">{counts.lab}</span>
              </button>
            </div>
          </div>

          <div className="filter-group">
            <span className="control-label">Status</span>
            <div
              className="segmented-control"
              role="group"
              aria-label="Availability status filter"
            >
              {["all", "available", "occupied"].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`seg-btn ${status === st ? "active" : ""}`}
                  onClick={() => setStatus(st)}
                >
                  {st.charAt(0).toUpperCase() + st.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label className="control-label" htmlFor="floorSelect">
              Floor
            </label>
            <select
              id="floorSelect"
              className="select-input"
              value={floor}
              onChange={(e) => setFloor(e.target.value)}
            >
              <option value="all">All Floors</option>
              <option value="4">4th Floor</option>
              <option value="5">5th Floor</option>
              <option value="6">6th Floor</option>
              <option value="9">9th Floor</option>
              <option value="10">10th Floor</option>
            </select>
          </div>

          <div className="filter-group search-group">
            <label className="control-label" htmlFor="searchInput">
              Search
            </label>
            <div className="search-wrap">
              <svg
                className="search-icon"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                id="searchInput"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Room, course, teacher, section..."
                autoComplete="off"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Summary KPI Strip */}
      <section className="kpi-strip" aria-label="Availability summary">
        <button
          type="button"
          className="kpi-card"
          onClick={() => setStatus("all")}
        >
          <span className="kpi-label">Showing Rooms</span>
          <span className="kpi-value">{baseFiltered.length}</span>
          <span className="kpi-sub">
            {timeMode === "point"
              ? `at ${formatTime12(startMin)}`
              : `${formatTime12(startMin)} – ${formatTime12(endMin)}`}
          </span>
        </button>

        <button
          type="button"
          className="kpi-card kpi-available"
          onClick={() => setStatus("available")}
        >
          <span className="kpi-label">Available</span>
          <span className="kpi-value">{availableCount}</span>
          <span className="kpi-sub">Click to filter free</span>
        </button>

        <button
          type="button"
          className="kpi-card kpi-occupied"
          onClick={() => setStatus("occupied")}
        >
          <span className="kpi-label">Occupied</span>
          <span className="kpi-value">{occupiedCount}</span>
          <span className="kpi-sub">Click to filter busy</span>
        </button>

        <button
          type="button"
          className="kpi-card kpi-lab"
          onClick={() => {
            setRoomType("lab");
            setStatus("available");
          }}
        >
          <span className="kpi-label">Free Lab Rooms</span>
          <span className="kpi-value">{freeLabsCount}</span>
          <span className="kpi-sub">Click to view free labs</span>
        </button>
      </section>

      {/* Main Content */}
      <main className="main-content">
        {dayClassCount === 0 && (
          <div className="day-notice-banner">
            <span>
              No routine classes added for <strong>{selectedDay}</strong> yet — all rooms show as available.
            </span>
            <button
              type="button"
              className="reset-btn"
              onClick={() => setSelectedDay(DEFAULT_DAY)}
            >
              Switch to {DEFAULT_DAY} Routine
            </button>
          </div>
        )}

        {finalRooms.length === 0 ? (
          <div className="empty-state">
            <svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <h3>No rooms match your filters</h3>
            <p>
              Try clearing your search or switching room type / status filters.
            </p>
            <button type="button" className="reset-btn" onClick={resetFilters}>
              Reset Filters
            </button>
          </div>
        ) : view === "cards" ? (
          <div className="cards-grid">
            {finalRooms.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                markerMin={startMin}
                selectedDay={selectedDay}
                onSelect={setSelectedRoom}
              />
            ))}
          </div>
        ) : (
          <TimelineMatrix
            rooms={finalRooms}
            markerMin={startMin}
            onSelect={setSelectedRoom}
          />
        )}
      </main>

      <RoomModal
        room={selectedRoom}
        selectedDay={selectedDay}
        onClose={() => setSelectedRoom(null)}
      />
    </div>
  );
}

