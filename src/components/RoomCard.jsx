import {
  DAY_END_MIN,
  DAY_START_MIN,
  DAY_TOTAL_MIN,
  formatDuration,
  formatTime12,
  getCurrentFreeWindow,
  getNextClass,
  getNextFreeWindow,
} from "../utils/schedule.js";

export default function RoomCard({ room, markerMin, selectedDay = "Saturday", onSelect }) {
  const markerPct = Math.max(
    0,
    Math.min(100, ((markerMin - DAY_START_MIN) / DAY_TOTAL_MIN) * 100)
  );
  const currentFreeWin = getCurrentFreeWindow(room, markerMin);
  const nextFreeWin = getNextFreeWindow(room, markerMin);
  const nextClass = getNextClass(room, markerMin);

  return (
    <article
      className={`room-card ${room.isAvailable ? "is-available" : "is-occupied"}`}
      onClick={() => onSelect(room)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(room);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`View schedule for ${room.label}`}
    >
      <div className="card-top">
        <div className="room-title-wrap">
          <span className="room-number">{room.label}</span>
          <div className="room-tags">
            {room.type === "lab" ? (
              <span className="tag tag-lab">Lab Room</span>
            ) : (
              <span className="tag tag-classroom">Classroom</span>
            )}
            <span className="tag tag-floor">{room.floor}th Floor</span>
          </div>
        </div>
        <span className={`status-pill ${room.isAvailable ? "available" : "occupied"}`}>
          {room.isAvailable ? "Available" : "Occupied"}
        </span>
      </div>

      <div className="card-body">
        {!room.isAvailable ? (
          <>
            {room.occupying.map((c, idx) => (
              <div className="current-class-box" key={`${c.section}-${c.start}-${idx}`}>
                <div className="class-course">
                  {c.course} &middot; Sec {c.section}
                </div>
                <div className="class-meta">
                  {c.teacher} &middot; {formatTime12(c.startMin)} – {formatTime12(c.endMin)}
                </div>
              </div>
            ))}
            <div className="next-free-line">
              {nextFreeWin ? (
                <>
                  Next free:{" "}
                  <span className="free-time-badge">
                    {formatTime12(nextFreeWin.startMin)} – {formatTime12(nextFreeWin.endMin)}
                  </span>{" "}
                  ({formatDuration(nextFreeWin.endMin - nextFreeWin.startMin)})
                </>
              ) : (
                <span>No more free slots until 5:30 PM</span>
              )}
            </div>
          </>
        ) : currentFreeWin ? (
          <div className="free-info">
            <span className="free-highlight">
              Free until {formatTime12(currentFreeWin.endMin)} (
              {formatDuration(currentFreeWin.endMin - markerMin)} left)
            </span>
            <span className="free-window-range">
              Window: {formatTime12(currentFreeWin.startMin)} –{" "}
              {formatTime12(currentFreeWin.endMin)} (
              {formatDuration(currentFreeWin.endMin - currentFreeWin.startMin)})
            </span>
            {currentFreeWin.endMin < DAY_END_MIN && nextClass ? (
              <span className="next-class-line">
                Next class: {nextClass.course} ({nextClass.section}) at{" "}
                {formatTime12(nextClass.startMin)}
              </span>
            ) : (
              <span className="next-class-line">Free for the rest of the day</span>
            )}
          </div>
        ) : (
          <div className="free-info">
            <span className="free-highlight">Free until 5:30 PM</span>
          </div>
        )}
      </div>

      <div className="mini-timeline-wrap">
        <div className="mini-timeline">
          {room.classes.map((c, idx) => {
            const left = ((c.startMin - DAY_START_MIN) / DAY_TOTAL_MIN) * 100;
            const width = ((c.endMin - c.startMin) / DAY_TOTAL_MIN) * 100;
            return (
              <div
                key={`${c.section}-${c.start}-${idx}`}
                className={`mini-block ${room.type === "lab" ? "is-lab" : ""}`}
                style={{ left: `${left}%`, width: `${width}%` }}
                title={`${c.course} (${c.section}) ${formatTime12(c.startMin)}–${formatTime12(c.endMin)}`}
              />
            );
          })}
          <div className="mini-marker" style={{ left: `${markerPct}%` }} />
        </div>
        <div className="mini-axis">
          <span>8:30 AM</span>
          <span>1:00 PM</span>
          <span>5:30 PM</span>
        </div>
      </div>
    </article>
  );
}

