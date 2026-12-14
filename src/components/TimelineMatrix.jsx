import {
  DAY_START_MIN,
  DAY_TOTAL_MIN,
  formatTime12,
} from "../utils/schedule.js";

const TICKS = [
  { min: 510, label: "8:30 AM" },
  { min: 600, label: "10:00 AM" },
  { min: 690, label: "11:30 AM" },
  { min: 780, label: "1:00 PM" },
  { min: 870, label: "2:30 PM" },
  { min: 960, label: "4:00 PM" },
  { min: 1050, label: "5:30 PM" },
];

export default function TimelineMatrix({ rooms, markerMin, onSelect }) {
  const markerPct = Math.max(
    0,
    Math.min(100, ((markerMin - DAY_START_MIN) / DAY_TOTAL_MIN) * 100)
  );

  return (
    <div className="timeline-wrapper">
      <div className="timeline-legend">
        <span>
          <i className="legend-dot free" /> Available
        </span>
        <span>
          <i className="legend-dot occupied" /> Theory / Regular Class
        </span>
        <span>
          <i className="legend-dot lab-occupied" /> Lab Session
        </span>
        <span>
          <i className="legend-line" /> Selected Time
        </span>
      </div>

      <div className="timeline-scroll">
        <div className="timeline-grid">
          <div className="tl-header">
            <div>Room</div>
            <div className="tl-axis">
              {TICKS.map((t) => {
                const pct = ((t.min - DAY_START_MIN) / DAY_TOTAL_MIN) * 100;
                return (
                  <span key={t.min} className="tl-tick" style={{ left: `${pct}%` }}>
                    {t.label}
                  </span>
                );
              })}
            </div>
          </div>

          {rooms.map((room) => (
            <div
              key={room.id}
              className="tl-row"
              onClick={() => onSelect(room)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(room);
                }
              }}
            >
              <div className="tl-room-cell">
                <span className="tl-room-name">{room.label}</span>
                {room.type === "lab" ? (
                  <span className="tag tag-lab">Lab</span>
                ) : (
                  <span className="tag tag-classroom">Class</span>
                )}
              </div>

              <div className="tl-track">
                {room.classes.map((c, idx) => {
                  const left = ((c.startMin - DAY_START_MIN) / DAY_TOTAL_MIN) * 100;
                  const width = ((c.endMin - c.startMin) / DAY_TOTAL_MIN) * 100;
                  return (
                    <div
                      key={`${c.section}-${c.start}-${idx}`}
                      className={`tl-block ${room.type === "lab" ? "is-lab" : ""}`}
                      style={{ left: `${left}%`, width: `${width}%` }}
                      title={`${c.course} · Sec ${c.section} · ${c.teacher} (${formatTime12(c.startMin)}–${formatTime12(c.endMin)})`}
                    >
                      <span className="tl-block-title">
                        {c.course} ({c.section})
                      </span>
                      <span className="tl-block-sub">{c.teacher}</span>
                    </div>
                  );
                })}
                <div className="tl-marker" style={{ left: `${markerPct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

