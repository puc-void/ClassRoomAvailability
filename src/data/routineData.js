/**
 * Room & Time Configuration
 * All scheduled classes are loaded dynamically from NeonDB.
 */

export const DAYS_OF_WEEK = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
];

export const DEFAULT_DAY = "Saturday";
export const DAY_START_TIME = "08:30"; // 8:30 AM
export const DAY_END_TIME = "17:30";   // 5:30 PM

export const QUICK_SLOTS = [
  { start: "08:30", end: "10:00", label: "8:30 – 10:00" },
  { start: "10:00", end: "11:30", label: "10:00 – 11:30" },
  { start: "11:30", end: "13:00", label: "11:30 – 1:00" },
  { start: "13:00", end: "14:30", label: "1:00 – 2:30" },
  { start: "14:30", end: "16:00", label: "2:30 – 4:00" },
  { start: "16:00", end: "17:30", label: "4:00 – 5:30" },
];

export const ROOM_METADATA = {};

export const SATURDAY_CLASSES = [];

export const ROUTINES_BY_DAY = {
  Saturday: [],
  Sunday: [],
  Monday: [],
  Tuesday: [],
  Wednesday: [],
  Thursday: [],
};
