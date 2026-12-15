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

export const convert12To24 = (time12) => {
  if (!time12) return "08:30";
  const match = time12.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return time12;
  let hours = Number(match[1]);
  const mins = match[2];
  const period = match[3].toUpperCase();
  if (period === "PM" && hours !== 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;
  return `${String(hours).padStart(2, "0")}:${mins}`;
};

const ORDINAL_MAP = {
  "1": "1st",
  "2": "2nd",
  "3": "3rd",
  "4": "4th",
  "5": "5th",
  "6": "6th",
  "7": "7th",
  "8": "8th",
};

export const customEntryToScheduleClass = (entry) => {
  const semNumMatch = (entry.semester || "").match(/\d+/);
  const semNum = semNumMatch ? semNumMatch[0] : "";
  const semester = ORDINAL_MAP[semNum] || entry.semester || "";
  const section = semNum && entry.section ? `${semNum}${entry.section}` : entry.section || "";
  return {
    id: entry.id,
    semester,
    section,
    start: convert12To24(entry.timeFrom),
    end: convert12To24(entry.timeTo),
    course: entry.courseName,
    teacher: entry.teacherName,
    room: (entry.roomNumber || "").trim(),
    isCustom: true,
  };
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

export function buildRoomsForDay(day = DEFAULT_DAY, customEntries = []) {
  const builtInClasses = ROUTINES_BY_DAY[day] || [];
  const customClasses = customEntries
    .filter((entry) => entry.day === day)
    .map(customEntryToScheduleClass);
  const dayClasses = [...builtInClasses, ...customClasses];

  const metaMap = { ...ROOM_METADATA };
  for (const entry of customEntries) {
    const roomId = (entry.roomNumber || "").trim();
    if (roomId && !metaMap[roomId]) {
      const numeric = parseInt(roomId, 10);
      const inferredFloor =
        !Number.isNaN(numeric) && numeric >= 100 ? Math.floor(numeric / 100) : 0;
      const isLab = entry.roomType === "Lab" || /lab/i.test(roomId);
      metaMap[roomId] = {
        type: isLab ? "lab" : "classroom",
        floor: inferredFloor,
        label: /^\d+$/.test(roomId) ? `Room ${roomId}` : roomId,
      };
    }
  }

  return Object.entries(metaMap)
    .map(([id, meta]) => {
      const classes = dayClasses
        .filter((c) => c.room.toLowerCase() === id.toLowerCase())
        .map((c) => ({
          ...c,
          startMin: toMinutes(c.start),
          endMin: toMinutes(c.end),
        }))
        .sort((a, b) => a.startMin - b.startMin);

      return {
        id,
        num: Number(id) || 9999,
        ...meta,
        classes,
        freeWindows: computeFreeWindows(classes),
      };
    })
    .sort((a, b) => a.num - b.num || a.id.localeCompare(b.id));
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

