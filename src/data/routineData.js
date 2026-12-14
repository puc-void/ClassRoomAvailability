/**
 * Saturday Routine Data
 * Times are represented in 24h "HH:MM" strings for readability.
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

export const ROOM_METADATA = {
  "404": { type: "classroom", floor: 4, label: "Room 404" },
  "405": { type: "classroom", floor: 4, label: "Room 405" },
  "406": { type: "classroom", floor: 4, label: "Room 406" },
  "408": { type: "classroom", floor: 4, label: "Room 408" },
  "409": { type: "classroom", floor: 4, label: "Room 409" },
  "410": { type: "classroom", floor: 4, label: "Room 410" },
  "411": { type: "classroom", floor: 4, label: "Room 411" },
  "503": { type: "lab",       floor: 5, label: "Room 503", note: "MML Lab" },
  "506": { type: "lab",       floor: 5, label: "Room 506", note: "IEEL / DEPTL Lab" },
  "510": { type: "classroom", floor: 5, label: "Room 510" },
  "601": { type: "lab",       floor: 6, label: "Room 601", note: "DSL / ALGOL Lab" },
  "604": { type: "lab",       floor: 6, label: "Room 604", note: "AIL / MAD / STQAL Lab" },
  "605": { type: "classroom", floor: 6, label: "Room 605" },
  "606": { type: "lab",       floor: 6, label: "Room 606", note: "CPL / OSL Lab & Theory" },
  "608": { type: "lab",       floor: 6, label: "Room 608", note: "ALGOL Lab & Theory" },
  "610": { type: "classroom", floor: 6, label: "Room 610" },
  "611": { type: "classroom", floor: 6, label: "Room 611" },
  "612": { type: "classroom", floor: 6, label: "Room 612" },
  "613": { type: "classroom", floor: 6, label: "Room 613" },
  "901": { type: "lab",       floor: 9, label: "Room 901", note: "TWP Lab" },
  "902": { type: "lab",       floor: 9, label: "Room 902", note: "TWP Lab" },
  "903": { type: "classroom", floor: 9, label: "Room 903" },
  "904": { type: "lab",       floor: 9, label: "Room 904", note: "ALGOL / DBMSL / STQAL Lab" },
  "905": { type: "lab",       floor: 9, label: "Room 905", note: "SDP Lab" },
  "909": { type: "lab",       floor: 9, label: "Room 909", note: "OOPL Lab" },
  "910": { type: "classroom", floor: 9, label: "Room 910" },
  "1001": { type: "classroom", floor: 10, label: "Room 1001" },
  "1002": { type: "classroom", floor: 10, label: "Room 1002" },
  "1003": { type: "classroom", floor: 10, label: "Room 1003" },
  "1004": { type: "classroom", floor: 10, label: "Room 1004" },
};

export const SATURDAY_CLASSES = [
  // 1st Semester
  { semester: "1st", section: "1A", start: "10:00", end: "11:30", course: "GE", teacher: "Ataur", room: "611" },
  { semester: "1st", section: "1A", start: "11:30", end: "13:00", course: "MED", teacher: "MOSTAFIZUR", room: "606" },
  { semester: "1st", section: "1A", start: "14:30", end: "17:30", course: "IEEL", teacher: "KMAY", room: "506" },

  { semester: "1st", section: "1B", start: "10:00", end: "11:30", course: "MED", teacher: "MOSTAFIZUR", room: "606" },
  { semester: "1st", section: "1B", start: "11:30", end: "13:00", course: "GE", teacher: "Ataur", room: "611" },

  // 2nd Semester
  { semester: "2nd", section: "2A", start: "10:00", end: "11:30", course: "EE", teacher: "TMH", room: "410" },
  { semester: "2nd", section: "2A", start: "11:30", end: "13:00", course: "ICMP", teacher: "NME", room: "409" },

  { semester: "2nd", section: "2B", start: "11:30", end: "13:00", course: "EE", teacher: "TMH", room: "410" },
  { semester: "2nd", section: "2B", start: "13:00", end: "14:30", course: "ICMP", teacher: "NME", room: "611" },

  { semester: "2nd", section: "2C", start: "10:00", end: "11:30", course: "ICMP", teacher: "MIHIR", room: "411" },
  { semester: "2nd", section: "2C", start: "13:00", end: "14:30", course: "EE", teacher: "TMH", room: "410" },

  { semester: "2nd", section: "2D", start: "08:30", end: "10:00", course: "CPL", teacher: "MFF", room: "606" },
  { semester: "2nd", section: "2D", start: "10:00", end: "11:30", course: "ICMP", teacher: "DIL AFROZE", room: "613" },
  { semester: "2nd", section: "2D", start: "11:30", end: "14:30", course: "DSL", teacher: "AJT", room: "601" },

  { semester: "2nd", section: "2E", start: "08:30", end: "10:00", course: "DMNT", teacher: "RM", room: "1004" },
  { semester: "2nd", section: "2E", start: "10:00", end: "11:30", course: "EDC", teacher: "AIR", room: "1003" },
  { semester: "2nd", section: "2E", start: "11:30", end: "13:00", course: "ICMP", teacher: "DIL AFROZE", room: "613" },

  { semester: "2nd", section: "2F", start: "10:00", end: "11:30", course: "DMNT", teacher: "RM", room: "1004" },
  { semester: "2nd", section: "2F", start: "11:30", end: "13:00", course: "EDC", teacher: "AIR", room: "1003" },
  { semester: "2nd", section: "2F", start: "13:00", end: "14:30", course: "ICMP", teacher: "DIL AFROZE", room: "613" },

  // 3rd Semester
  { semester: "3rd", section: "3A", start: "08:30", end: "11:30", course: "CEng", teacher: "Rumana", room: "612" },
  { semester: "3rd", section: "3A", start: "13:00", end: "14:30", course: "DEPT", teacher: "NM", room: "406" },

  { semester: "3rd", section: "3B", start: "08:30", end: "11:30", course: "DEPTL", teacher: "MTS", room: "506" },
  { semester: "3rd", section: "3B", start: "11:00", end: "14:30", course: "NM", teacher: "ST", room: "608" },

  { semester: "3rd", section: "3C", start: "09:00", end: "11:00", course: "BS", teacher: "SN", room: "510" },
  { semester: "3rd", section: "3C", start: "11:30", end: "14:30", course: "CEng", teacher: "Alamgir", room: "1001" },
  { semester: "3rd", section: "3C", start: "16:00", end: "17:30", course: "DEPT", teacher: "NM", room: "406" },

  { semester: "3rd", section: "3D", start: "08:30", end: "11:30", course: "CEng", teacher: "Alamgir", room: "1001" },
  { semester: "3rd", section: "3D", start: "11:30", end: "13:30", course: "BS", teacher: "SN", room: "510" },
  { semester: "3rd", section: "3D", start: "14:30", end: "16:00", course: "DEPT", teacher: "NM", room: "406" },

  { semester: "3rd", section: "3E", start: "11:30", end: "13:00", course: "DEPT", teacher: "HASAN", room: "404" },
  { semester: "3rd", section: "3E", start: "13:30", end: "15:30", course: "BS", teacher: "SN", room: "510" },
  { semester: "3rd", section: "3E", start: "16:00", end: "17:30", course: "CGVA", teacher: "KLD", room: "404" },

  { semester: "3rd", section: "3F", start: "10:00", end: "11:30", course: "DEPT", teacher: "HASAN", room: "404" },
  { semester: "3rd", section: "3F", start: "11:30", end: "14:30", course: "OOPL", teacher: "KMN", room: "909" },

  // 4th Semester
  { semester: "4th", section: "4A", start: "10:00", end: "11:30", course: "DBMS", teacher: "NAK", room: "405" },
  { semester: "4th", section: "4A", start: "11:30", end: "13:00", course: "BFE", teacher: "JAHID", room: "1002" },
  { semester: "4th", section: "4A", start: "14:30", end: "17:30", course: "MML", teacher: "MHE", room: "503" },

  { semester: "4th", section: "4B", start: "10:00", end: "11:30", course: "BFE", teacher: "SAJJA", room: "1002" },
  { semester: "4th", section: "4B", start: "11:30", end: "14:30", course: "MML", teacher: "MHE", room: "503" },
  { semester: "4th", section: "4B", start: "14:30", end: "17:30", course: "ALGOL", teacher: "MHN", room: "904" },

  { semester: "4th", section: "4C", start: "08:30", end: "11:30", course: "ALGOL", teacher: "NBH", room: "608" },
  { semester: "4th", section: "4C", start: "13:00", end: "14:30", course: "BFE", teacher: "AYESHA H", room: "1002" },

  { semester: "4th", section: "4D", start: "08:30", end: "11:30", course: "DBMSL", teacher: "MRI", room: "904" },
  { semester: "4th", section: "4D", start: "13:00", end: "14:30", course: "MLADE", teacher: "AMAN", room: "610" },
  { semester: "4th", section: "4D", start: "14:30", end: "16:00", course: "BFE", teacher: "AYESHA H", room: "1002" },

  { semester: "4th", section: "4E", start: "08:30", end: "11:30", course: "ALGOL", teacher: "TH", room: "601" },
  { semester: "4th", section: "4E", start: "13:00", end: "14:30", course: "DBMS", teacher: "ABBAS", room: "405" },
  { semester: "4th", section: "4E", start: "14:30", end: "16:00", course: "BFE", teacher: "JAHID", room: "1004" },

  { semester: "4th", section: "4F", start: "13:00", end: "14:30", course: "BFE", teacher: "JAHID", room: "1004" },
  { semester: "4th", section: "4F", start: "14:30", end: "16:00", course: "DBMS", teacher: "ABBAS", room: "405" },

  // 5th Semester
  { semester: "5th", section: "5A", start: "08:30", end: "10:00", course: "ISD", teacher: "ATIQUR", room: "406" },
  { semester: "5th", section: "5A", start: "11:30", end: "14:30", course: "AIL", teacher: "NR", room: "604" },

  { semester: "5th", section: "5B", start: "08:30", end: "11:30", course: "MAD", teacher: "TMC", room: "604" },
  { semester: "5th", section: "5B", start: "11:30", end: "13:00", course: "ISD", teacher: "ATIQUR", room: "406" },
  { semester: "5th", section: "5B", start: "13:00", end: "14:30", course: "OS", teacher: "AYESHA", room: "409" },

  { semester: "5th", section: "5C", start: "08:30", end: "10:00", course: "OS", teacher: "SHUHENA", room: "404" },
  { semester: "5th", section: "5C", start: "10:00", end: "11:30", course: "ISD", teacher: "ATIQUR", room: "406" },
  { semester: "5th", section: "5C", start: "11:30", end: "13:00", course: "COA", teacher: "RASHED", room: "408" },
  { semester: "5th", section: "5C", start: "13:00", end: "14:30", course: "OSL", teacher: "TH", room: "606" },
  { semester: "5th", section: "5C", start: "16:00", end: "17:30", course: "AL", teacher: "JAMSHED", room: "613" },

  { semester: "5th", section: "5D", start: "10:00", end: "11:30", course: "COA", teacher: "RASHED", room: "408" },
  { semester: "5th", section: "5D", start: "11:30", end: "13:00", course: "OS", teacher: "MFF", room: "1004" },
  { semester: "5th", section: "5D", start: "13:00", end: "14:30", course: "ISD", teacher: "REFAZ", room: "903" },
  { semester: "5th", section: "5D", start: "14:30", end: "16:00", course: "AL", teacher: "JAMSHED", room: "613" },

  { semester: "5th", section: "5E", start: "11:30", end: "13:00", course: "SAP", teacher: "JALAL", room: "605" },
  { semester: "5th", section: "5E", start: "13:00", end: "14:30", course: "COA", teacher: "RASHED", room: "408" },

  { semester: "5th", section: "5F", start: "10:00", end: "11:30", course: "OS", teacher: "SHUHENA", room: "605" },
  { semester: "5th", section: "5F", start: "13:00", end: "14:30", course: "SAP", teacher: "JALAL", room: "605" },
  { semester: "5th", section: "5F", start: "16:00", end: "17:30", course: "COA", teacher: "ABBAS", room: "405" },

  { semester: "5th", section: "5G", start: "11:30", end: "13:00", course: "OS", teacher: "SHUHENA", room: "405" },
  { semester: "5th", section: "5G", start: "14:30", end: "16:00", course: "SAP", teacher: "AU", room: "1001" },

  // 6th Semester
  { semester: "6th", section: "6A", start: "08:30", end: "10:00", course: "DC", teacher: "FK", room: "610" },
  { semester: "6th", section: "6A", start: "10:00", end: "11:30", course: "PME", teacher: "TAMIM", room: "910" },
  { semester: "6th", section: "6A", start: "11:30", end: "13:00", course: "SDP", teacher: "THA", room: "905" },
  { semester: "6th", section: "6A", start: "13:00", end: "14:30", course: "SDP", teacher: "THA", room: "905" },
  { semester: "6th", section: "6A", start: "16:00", end: "17:30", course: "CCS", teacher: "AYESHA", room: "409" },

  { semester: "6th", section: "6B", start: "10:00", end: "11:30", course: "DC", teacher: "FK", room: "610" },
  { semester: "6th", section: "6B", start: "11:30", end: "13:00", course: "PME", teacher: "TAMIM", room: "910" },
  { semester: "6th", section: "6B", start: "14:30", end: "16:00", course: "CCS", teacher: "AYESHA", room: "409" },

  { semester: "6th", section: "6C", start: "10:00", end: "11:30", course: "SDP", teacher: "KMN / C2", room: "905" },
  { semester: "6th", section: "6C", start: "11:30", end: "13:00", course: "DC", teacher: "FK", room: "610" },
  { semester: "6th", section: "6C", start: "13:00", end: "14:30", course: "CCS", teacher: "KAMAL", room: "411" },
  { semester: "6th", section: "6C", start: "16:00", end: "17:30", course: "SE", teacher: "ABIR", room: "1003" },

  // 7th Semester
  { semester: "7th", section: "7A", start: "08:30", end: "11:30", course: "TWP", teacher: "SAIFUL", room: "901" },
  { semester: "7th", section: "7A", start: "11:30", end: "13:00", course: "ML", teacher: "MTH", room: "411" },
  { semester: "7th", section: "7A", start: "14:30", end: "17:30", course: "STQAL", teacher: "THA", room: "604" },

  { semester: "7th", section: "7B", start: "11:30", end: "14:30", course: "TWP", teacher: "SAIFUL", room: "901" },

  { semester: "7th", section: "7C", start: "10:00", end: "11:30", course: "TC", teacher: "AD", room: "409" },
  { semester: "7th", section: "7C", start: "11:30", end: "14:30", course: "STQAL", teacher: "TMC", room: "904" },
  { semester: "7th", section: "7C", start: "15:30", end: "17:30", course: "TWP", teacher: "SAIFUL", room: "901" },

  { semester: "7th", section: "7D", start: "08:30", end: "11:30", course: "TWP", teacher: "FORHAD", room: "902" },
  { semester: "7th", section: "7D", start: "11:30", end: "13:00", course: "ML", teacher: "ROKON", room: "903" },

  { semester: "7th", section: "7E", start: "08:30", end: "10:00", course: "ML", teacher: "ROKON", room: "903" },
  { semester: "7th", section: "7E", start: "11:30", end: "14:30", course: "TWP", teacher: "FORHAD", room: "902" },
  { semester: "7th", section: "7E", start: "14:30", end: "16:00", course: "STQA", teacher: "ABIR", room: "1003" },

  { semester: "7th", section: "7F", start: "10:00", end: "11:30", course: "ML", teacher: "ROKON", room: "903" },
  { semester: "7th", section: "7F", start: "13:00", end: "14:30", course: "STQA", teacher: "ABIR", room: "1003" },
  { semester: "7th", section: "7F", start: "14:30", end: "17:30", course: "TWP", teacher: "FORHAD", room: "902" },

  // 8th Semester
  { semester: "8th", section: "8A", start: "13:00", end: "14:30", course: "FMA", teacher: "FIROZA", room: "612" },
  { semester: "8th", section: "8A", start: "14:30", end: "16:00", course: "BDA", teacher: "REFAZ", room: "903" },
  { semester: "8th", section: "8A", start: "16:00", end: "17:30", course: "DM", teacher: "KAMAL", room: "411" },

  { semester: "8th", section: "8B", start: "11:30", end: "13:00", course: "FMA", teacher: "FIROZA", room: "612" },
  { semester: "8th", section: "8B", start: "14:30", end: "16:00", course: "DM", teacher: "KAMAL", room: "411" },
  { semester: "8th", section: "8B", start: "16:00", end: "17:30", course: "BDA", teacher: "REFAZ", room: "903" },
];

export const ROUTINES_BY_DAY = {
  Saturday: SATURDAY_CLASSES,
  Sunday: [],
  Monday: [],
  Tuesday: [],
  Wednesday: [],
  Thursday: [],
};

