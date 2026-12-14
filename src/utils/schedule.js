import {
  DAY_START_TIME,
  DAY_END_TIME,
  DEFAULT_DAY,
  ROOM_METADATA,
  ROUTINES_BY_DAY,
} from "../data/routineData.js";

export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export const formatTime12 = (mins) => {
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
};

export const formatDuration = (mins) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
};

export const DAY_START_MIN = toMinutes(DAY_START_TIME);
export const DAY_END_MIN = toMinutes(DAY_END_TIME);
export const DAY_TOTAL_MIN = DAY_END_MIN - DAY_START_MIN;

export function computeFreeWindows(classes) {
  if (classes.length === 0) {
    return [{ startMin: DAY_START_MIN, endMin: DAY_END_MIN }];
  }

  const merged = [];
  for (const c of classes) {
    const start = Math.max(DAY_START_MIN, c.startMin);
    const end = Math.min(DAY_END_MIN, c.endMin);
    if (merged.length === 0 || start > merged[merged.length - 1].endMin) {
      merged.push({ startMin: start, endMin: end });
    } else {
      merged[merged.length - 1].endMin = Math.max(merged[merged.length - 1].endMin, end);
    }
  }

  const free = [];
  let cursor = DAY_START_MIN;
  for (const block of merged) {
    if (block.startMin > cursor) {
      free.push({ startMin: cursor, endMin: block.startMin });
    }
    cursor = Math.max(cursor, block.endMin);
  }
  if (cursor < DAY_END_MIN) {
    free.push({ startMin: cursor, endMin: DAY_END_MIN });
  }
  return free;
}

export function buildRoomsForDay(day = DEFAULT_DAY) {
  const dayClasses = ROUTINES_BY_DAY[day] || [];
  return Object.entries(ROOM_METADATA)
    .map(([id, meta]) => {
      const classes = dayClasses
        .filter((c) => c.room === id)
        .map((c) => ({
          ...c,
          startMin: toMinutes(c.start),
          endMin: toMinutes(c.end),
        }))
        .sort((a, b) => a.startMin - b.startMin);

      return {
        id,
        num: Number(id),
        ...meta,
        classes,
        freeWindows: computeFreeWindows(classes),
      };
    })
    .sort((a, b) => a.num - b.num);
}

export const ROOMS = buildRoomsForDay(DEFAULT_DAY);

export function getOccupyingClasses(room, timeMode, startMin, endMin) {
  if (timeMode === "point") {
    return room.classes.filter((c) => c.startMin <= startMin && startMin < c.endMin);
  }
  const rangeEnd = Math.max(startMin + 1, endMin);
  return room.classes.filter((c) => c.startMin < rangeEnd && c.endMin > startMin);
}

export function getNextClass(room, afterMin) {
  return room.classes.find((c) => c.startMin >= afterMin) || null;
}

export function getCurrentFreeWindow(room, atMin) {
  return room.freeWindows.find((w) => w.startMin <= atMin && atMin < w.endMin) || null;
}

export function getNextFreeWindow(room, atMin) {
  return room.freeWindows.find((w) => w.startMin > atMin) || null;
}

