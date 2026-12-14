import { useEffect } from "react";
import { formatDuration, formatTime12 } from "../utils/schedule.js";

export default function RoomModal({ room, selectedDay = "Saturday", onClose }) {
  useEffect(() => {
    if (!room) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [room, onClose]);

  if (!room) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalRoomTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div className="modal-badges">
              {room.type === "lab" ? (
                <span className="tag tag-lab">Lab Room</span>
              ) : (
                <span className="tag tag-classroom">Classroom</span>
              )}
              <span className="tag tag-floor">{room.floor}th Floor</span>
            </div>
            <h2 id="modalRoomTitle">{room.label}</h2>
            <p className="modal-subtitle">
              {room.note
                ? `${room.note} · ${room.classes.length} scheduled class(es) on ${selectedDay}`
                : `${room.classes.length} scheduled class(es) on ${selectedDay}`}
            </p>
          </div>
          <button
            type="button"
            className="close-modal-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="modal-body">
          <div className="modal-section">
            <h3>Free Time Windows ({selectedDay})</h3>
            <div className="free-windows-list">
              {room.freeWindows.length === 0 ? (
                <p className="modal-subtitle">
                  No free windows between 8:30 AM and 5:30 PM.
                </p>
              ) : (
                room.freeWindows.map((w, idx) => (
                  <div className="free-window-item" key={idx}>
                    <span className="free-window-time">
                      {formatTime12(w.startMin)} – {formatTime12(w.endMin)}
                    </span>
                    <span className="free-window-dur">
                      Free for {formatDuration(w.endMin - w.startMin)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="modal-section">
            <h3>Scheduled Classes</h3>
            <div className="schedule-list">
              {room.classes.length === 0 ? (
                <p className="modal-subtitle">No classes scheduled.</p>
              ) : (
                room.classes.map((c, idx) => (
                  <div className="schedule-item" key={`${c.section}-${c.start}-${idx}`}>
                    <div className="schedule-item-left">
                      <span className="schedule-item-course">
                        {c.course} &middot; Sec {c.section} ({c.semester} Sem)
                      </span>
                      <span className="schedule-item-meta">
                        Instructor: {c.teacher}
                      </span>
                    </div>
                    <span className="schedule-item-time">
                      {formatTime12(c.startMin)} – {formatTime12(c.endMin)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

