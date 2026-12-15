import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Download,
  FlaskConical,
  GraduationCap,
  Pencil,
  Trash2,
} from 'lucide-react';
import AdminLoginPanel from '../components/AdminLoginPanel.jsx';
import AppNavbar from '../components/AppNavbar.jsx';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Select } from '../components/ui/select';
import { Skeleton } from '../components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import {
  buildRoomsForDay,
  convert12To24,
  formatTime12,
  getOccupyingClasses,
  toMinutes,
} from '../utils/schedule.js';

const SEMESTER_SECTIONS = {
  'Semester 1': ['A', 'B'],
  'Semester 2': ['A', 'B', 'C', 'D', 'E', 'F'],
  'Semester 3': ['A', 'B', 'C', 'D', 'E', 'F'],
  'Semester 4': ['A', 'B', 'C', 'D', 'E', 'F'],
  'Semester 5': ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
  'Semester 6': ['A', 'B', 'C'],
  'Semester 7': ['A', 'B', 'C', 'D', 'E', 'F'],
  'Semester 8': ['A', 'B'],
};

const SEMESTERS = Object.keys(SEMESTER_SECTIONS);
const ALL_SECTIONS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

const DAYS = [
  'Saturday',
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
];

const TIME_POINTS = [
  '8:30 AM',
  '9:00 AM',
  '9:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '12:00 PM',
  '12:30 PM',
  '1:00 PM',
  '1:30 PM',
  '2:00 PM',
  '2:30 PM',
  '3:00 PM',
  '3:30 PM',
  '4:00 PM',
  '4:30 PM',
  '5:00 PM',
  '5:30 PM',
  '6:00 PM',
];

export default function RoutineInputterPage({
  entries,
  onCreateEntry,
  onUpdateEntry,
  onDeleteEntry,
  onClearEntries,
  onUpdateRoomType,
  dbStatus,
  adminUser,
  authChecking,
  onLogin,
  onLogout,
  theme,
  setTheme,
  activePage,
  setActivePage,
}) {
  const [adminTab, setAdminTab] = useState('entry'); // 'entry' | 'rooms'
  const [semester, setSemester] = useState('Semester 1');
  const [section, setSection] = useState(SEMESTER_SECTIONS['Semester 1'][0]);
  const [day, setDay] = useState('Saturday');
  const [timeFrom, setTimeFrom] = useState(TIME_POINTS[0]);
  const [timeTo, setTimeTo] = useState(TIME_POINTS[3]);
  const [courseName, setCourseName] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const [filterSemester, setFilterSemester] = useState('ALL');
  const [filterSection, setFilterSection] = useState('ALL');
  const [filterDay, setFilterDay] = useState('ALL');

  const fromOptions = useMemo(() => TIME_POINTS.slice(0, -1), []);
  const toOptions = useMemo(() => {
    const idx = TIME_POINTS.indexOf(timeFrom);
    return TIME_POINTS.slice(idx + 1);
  }, [timeFrom]);

  const sectionOptions = useMemo(
    () => SEMESTER_SECTIONS[semester] || ['A'],
    [semester]
  );

  const filterSectionOptions = useMemo(
    () =>
      filterSemester === 'ALL'
        ? ALL_SECTIONS
        : SEMESTER_SECTIONS[filterSemester] || ALL_SECTIONS,
    [filterSemester]
  );

  const visibleEntries = useMemo(() => {
    return entries.filter((entry) => {
      const matchesSem = filterSemester === 'ALL' || entry.semester === filterSemester;
      const matchesSec = filterSection === 'ALL' || entry.section === filterSection;
      const matchesDay = filterDay === 'ALL' || entry.day === filterDay;
      return matchesSem && matchesSec && matchesDay;
    });
  }, [entries, filterSemester, filterSection, filterDay]);

  const roomStatuses = useMemo(() => {
    const entriesForCheck = editingId
      ? entries.filter((item) => item.id !== editingId)
      : entries;
    const roomsForDay = buildRoomsForDay(day, entriesForCheck);
    const startMin = toMinutes(convert12To24(timeFrom));
    const endMin = toMinutes(convert12To24(timeTo));

    return roomsForDay.map((room) => {
      const occupying = getOccupyingClasses(room, 'range', startMin, endMin);
      return {
        ...room,
        occupying,
        isAvailable: occupying.length === 0,
      };
    });
  }, [day, timeFrom, timeTo, entries, editingId]);

  const typedRoomStatus = useMemo(() => {
    const q = roomNumber.trim().toLowerCase();
    if (!q) return null;
    const found = roomStatuses.find((r) => r.id.toLowerCase() === q);
    if (found) return found;
    return {
      id: roomNumber.trim(),
      isAvailable: true,
      occupying: [],
    };
  }, [roomNumber, roomStatuses]);

  // Unique inputted rooms for the Classroom / Lab management menu
  const inputtedRooms = useMemo(() => {
    const map = new Map();
    for (const entry of entries) {
      const raw = (entry.roomNumber || '').trim();
      const key = raw.toLowerCase();
      if (!key) continue;
      if (!map.has(key)) {
        map.set(key, {
          roomNumber: raw,
          roomType: entry.roomType === 'Lab' ? 'Lab' : 'Class',
          classCount: 1,
        });
      } else {
        const existing = map.get(key);
        existing.classCount += 1;
        if (entry.roomType === 'Lab') existing.roomType = 'Lab';
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true })
    );
  }, [entries]);

  function handleSemesterChange(nextSemester) {
    setSemester(nextSemester);
    const validSections = SEMESTER_SECTIONS[nextSemester] || ['A'];
    if (!validSections.includes(section)) {
      setSection(validSections[0]);
    }
  }

  function handleFilterSemesterChange(nextFilterSem) {
    setFilterSemester(nextFilterSem);
    if (
      nextFilterSem !== 'ALL' &&
      filterSection !== 'ALL' &&
      !(SEMESTER_SECTIONS[nextFilterSem] || []).includes(filterSection)
    ) {
      setFilterSection('ALL');
    }
  }

  function handleTimeFromChange(nextFrom) {
    setTimeFrom(nextFrom);
    const nextIdx = TIME_POINTS.indexOf(nextFrom);
    const curToIdx = TIME_POINTS.indexOf(timeTo);
    if (curToIdx <= nextIdx) {
      setTimeTo(TIME_POINTS[nextIdx + 1]);
    }
  }

  function resetForm() {
    setCourseName('');
    setTeacherName('');
    setRoomNumber('');
    setEditingId(null);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedCourse = courseName.trim();
    const trimmedTeacher = teacherName.trim();
    const trimmedRoom = roomNumber.trim();

    if (!trimmedCourse || !trimmedTeacher || !trimmedRoom) {
      setError('Fill in Course Name, Course Teacher, and Room Number.');
      return;
    }

    const fromIdx = TIME_POINTS.indexOf(timeFrom);
    const toIdx = TIME_POINTS.indexOf(timeTo);
    if (fromIdx === -1 || toIdx === -1 || toIdx <= fromIdx) {
      setError('End time must be after start time.');
      return;
    }

    if (typedRoomStatus && !typedRoomStatus.isAvailable) {
      const firstOcc = typedRoomStatus.occupying[0];
      setError(
        `Room ${trimmedRoom} is occupied (${formatTime12(firstOcc.startMin)} – ${formatTime12(
          firstOcc.endMin
        )}) by ${firstOcc.course}.`
      );
      return;
    }

    const classTime = `${timeFrom} - ${timeTo}`;
    const existingRoom = inputtedRooms.find(
      (r) => r.roomNumber.toLowerCase() === trimmedRoom.toLowerCase()
    );
    const resolvedRoomType = existingRoom ? existingRoom.roomType : 'Class';
    setSaving(true);
    try {
      if (editingId) {
        await onUpdateEntry({
          id: editingId,
          semester,
          section,
          day,
          timeFrom,
          timeTo,
          classTime,
          courseName: trimmedCourse,
          teacherName: trimmedTeacher,
          roomNumber: trimmedRoom,
          roomType: resolvedRoomType,
        });
      } else {
        await onCreateEntry({
          id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
          semester,
          section,
          day,
          timeFrom,
          timeTo,
          classTime,
          courseName: trimmedCourse,
          teacherName: trimmedTeacher,
          roomNumber: trimmedRoom,
          roomType: resolvedRoomType,
        });
      }
      resetForm();
    } catch (err) {
      setError(err.message || 'Could not save entry.');
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(entry) {
    const validSections = SEMESTER_SECTIONS[entry.semester] || ['A'];
    setSemester(entry.semester);
    setSection(validSections.includes(entry.section) ? entry.section : validSections[0]);
    setDay(entry.day || 'Saturday');
    setTimeFrom(entry.timeFrom);
    setTimeTo(entry.timeTo);
    setCourseName(entry.courseName);
    setTeacherName(entry.teacherName);
    setRoomNumber(entry.roomNumber);
    setEditingId(entry.id);
    setError('');
  }

  function handleDelete(id) {
    onDeleteEntry(id);
    if (editingId === id) {
      resetForm();
    }
  }

  async function handleConfirmClearAll() {
    await onClearEntries();
    resetForm();
    setConfirmClearOpen(false);
  }

  async function handleDownloadPdf() {
    if (visibleEntries.length === 0) return;

    const [{ jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);

    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const title =
      filterSemester === 'ALL' ? 'Class Routine' : `Class Routine - ${filterSemester}`;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42);
    doc.text(title, 40, 48);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated on ${new Date().toLocaleDateString()}`, 40, 66);

    autoTable(doc, {
      startY: 82,
      head: [
        [
          'Semester',
          'Section',
          'Day',
          'Class Time',
          'Course Name',
          'Course Teacher',
          'Room',
          'Type',
        ],
      ],
      body: visibleEntries.map((item) => [
        item.semester,
        item.section || '-',
        item.day || '-',
        item.classTime,
        item.courseName,
        item.teacherName,
        item.roomNumber,
        item.roomType || 'Class',
      ]),
      styles: {
        font: 'helvetica',
        fontSize: 9.5,
        cellPadding: 7,
        textColor: [30, 41, 59],
      },
      headStyles: {
        fillColor: [79, 70, 229],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      margin: { left: 40, right: 40 },
    });

    const fileSuffix =
      filterSemester === 'ALL' ? 'all' : filterSemester.toLowerCase().replace(/\s+/g, '-');
    doc.save(`class-routine-${fileSuffix}.pdf`);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-4 pb-12">
      <AppNavbar
        title="Admin Panel"
        subtitle="Routine Entry & Room Management"
        activePage={activePage}
        setActivePage={setActivePage}
        customCount={entries.length}
        dbStatus={dbStatus}
        theme={theme}
        setTheme={setTheme}
        adminUser={adminUser}
        onLogout={onLogout}
      />

      {authChecking ? (
        <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-5">
          <Card className="p-5 space-y-4">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-11 w-full" />
          </Card>
          <Card className="p-5 space-y-4">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-64 w-full" />
          </Card>
        </div>
      ) : !adminUser ? (
        <AdminLoginPanel onLogin={onLogin} />
      ) : (
        <div className="space-y-5">
          {/* Admin Sub-Menu */}
          <div className="inline-flex items-center rounded-xl border border-border bg-muted p-1 gap-1">
            <button
              type="button"
              onClick={() => setAdminTab('entry')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all cursor-pointer ${
                adminTab === 'entry'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <CalendarPlus className="h-4 w-4" />
              Routine Entry
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('rooms')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all cursor-pointer ${
                adminTab === 'rooms'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              Classroom / Lab
              {inputtedRooms.length > 0 && (
                <Badge variant="secondary" className="px-2 py-0.5 text-xs">
                  {inputtedRooms.length}
                </Badge>
              )}
            </button>
          </div>

          {adminTab === 'rooms' ? (
            <Card aria-label="Classroom and Lab Type Selection">
              <CardHeader className="pb-4">
                <CardTitle>Classroom / Lab Selection</CardTitle>
              </CardHeader>
              <CardContent>
                {inputtedRooms.length === 0 ? (
                  <div className="py-12 text-center text-sm text-muted-foreground">
                    No rooms inputted yet. Add classes in Routine Entry first.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {inputtedRooms.map((item) => (
                      <div
                        key={item.roomNumber}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate">
                            Room {item.roomNumber}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {item.classCount} {item.classCount === 1 ? 'class' : 'classes'}
                          </p>
                        </div>

                        <div className="inline-flex rounded-lg border border-border bg-muted p-0.5 gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onUpdateRoomType(item.roomNumber, 'Class')}
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                              item.roomType === 'Class'
                                ? 'bg-card text-foreground shadow-2xs'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            <GraduationCap className="h-3.5 w-3.5 text-indigo-500" />
                            Classroom
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateRoomType(item.roomNumber, 'Lab')}
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                              item.roomType === 'Lab'
                                ? 'bg-card text-foreground shadow-2xs'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            <FlaskConical className="h-3.5 w-3.5 text-violet-500" />
                            Lab
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <main className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-5 items-start">
              {/* Left Panel: Routine Entry Form */}
              <Card aria-label="Routine Entry">
                <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
                  <div className="flex items-center gap-2">
                    <CalendarPlus className="h-4 w-4 text-primary" />
                    <CardTitle>{editingId ? 'Edit Routine Entry' : 'Routine Entry'}</CardTitle>
                  </div>
                  {editingId && (
                    <Button type="button" variant="ghost" size="sm" onClick={resetForm}>
                      Cancel
                    </Button>
                  )}
                </CardHeader>

                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="semesterSelect" className="text-xs font-medium text-muted-foreground">
                      Semester
                    </label>
                    <Select
                      id="semesterSelect"
                      value={semester}
                      onChange={(e) => handleSemesterChange(e.target.value)}
                    >
                      {SEMESTERS.map((sem) => (
                        <option key={sem} value={sem}>
                          {sem}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="sectionSelect" className="text-xs font-medium text-muted-foreground">
                      Section
                    </label>
                    <Select
                      id="sectionSelect"
                      value={section}
                      onChange={(e) => setSection(e.target.value)}
                    >
                      {sectionOptions.map((sec) => (
                        <option key={sec} value={sec}>
                          Section {sec}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="daySelect" className="text-xs font-medium text-muted-foreground">
                    Day
                  </label>
                  <Select
                    id="daySelect"
                    value={day}
                    onChange={(e) => setDay(e.target.value)}
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="timeFromSelect" className="text-xs font-medium text-muted-foreground">
                      Time From
                    </label>
                    <Select
                      id="timeFromSelect"
                      value={timeFrom}
                      onChange={(e) => handleTimeFromChange(e.target.value)}
                    >
                      {fromOptions.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="timeToSelect" className="text-xs font-medium text-muted-foreground">
                      Time To
                    </label>
                    <Select
                      id="timeToSelect"
                      value={timeTo}
                      onChange={(e) => setTimeTo(e.target.value)}
                    >
                      {toOptions.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="courseNameInput" className="text-xs font-medium text-muted-foreground">
                    Course Name
                  </label>
                  <Input
                    id="courseNameInput"
                    placeholder="Course name"
                    value={courseName}
                    onChange={(e) => {
                      setCourseName(e.target.value);
                      if (error) setError('');
                    }}
                    autoComplete="off"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="teacherNameInput" className="text-xs font-medium text-muted-foreground">
                    Course Teacher
                  </label>
                  <Input
                    id="teacherNameInput"
                    placeholder="Teacher name"
                    value={teacherName}
                    onChange={(e) => {
                      setTeacherName(e.target.value);
                      if (error) setError('');
                    }}
                    autoComplete="off"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="roomNumberInput" className="text-xs font-medium text-muted-foreground">
                    Room Number
                  </label>
                  <Input
                    id="roomNumberInput"
                    placeholder="Room number"
                    value={roomNumber}
                    onChange={(e) => {
                      setRoomNumber(e.target.value);
                      if (error) setError('');
                    }}
                    autoComplete="off"
                  />

                  {typedRoomStatus && (
                    <div
                      className={`mt-2 rounded-lg border px-3 py-2 text-xs ${
                        typedRoomStatus.isAvailable
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {typedRoomStatus.isAvailable ? (
                        <span>
                          <strong>Available:</strong> {typedRoomStatus.id}
                        </span>
                      ) : (
                        <span>
                          <strong>Occupied:</strong> {typedRoomStatus.id} (
                          {typedRoomStatus.occupying
                            .map((occ) => `${occ.course}, ${occ.section}`)
                            .join('; ')}
                          )
                        </span>
                      )}
                    </div>
                  )}

                  {roomStatuses.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1 max-h-24 overflow-y-auto">
                      {roomStatuses.map((room) => (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => {
                            setRoomNumber(room.id);
                            if (error) setError('');
                          }}
                          className="cursor-pointer transition-transform hover:scale-105"
                        >
                          <Badge variant={room.isAvailable ? 'success' : 'destructive'}>
                            {room.id}
                          </Badge>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {error && (
                  <div
                    className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400"
                    role="alert"
                  >
                    {error}
                  </div>
                )}

                <Button type="submit" size="lg" className="w-full ri-btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Update Class' : 'Add to Routine'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Right Panel: Preview + Download PDF */}
          <Card className="flex flex-col min-h-[500px]" aria-label="Routine Preview">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 pb-4">
              <CardTitle>Routine Preview</CardTitle>

              <div className="flex items-center gap-2 flex-wrap">
                <Select
                  aria-label="Filter by semester"
                  className="h-9 w-auto text-sm"
                  value={filterSemester}
                  onChange={(e) => handleFilterSemesterChange(e.target.value)}
                >
                  <option value="ALL">All Semesters</option>
                  {SEMESTERS.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label="Filter by section"
                  className="h-9 w-auto text-sm"
                  value={filterSection}
                  onChange={(e) => setFilterSection(e.target.value)}
                >
                  <option value="ALL">All Sections</option>
                  {filterSectionOptions.map((sec) => (
                    <option key={sec} value={sec}>
                      Section {sec}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label="Filter by day"
                  className="h-9 w-auto text-sm"
                  value={filterDay}
                  onChange={(e) => setFilterDay(e.target.value)}
                >
                  <option value="ALL">All Days</option>
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => setConfirmClearOpen(true)}
                  disabled={entries.length === 0}
                >
                  Clear All
                </Button>
              </div>
            </CardHeader>

            <CardContent className="flex-1">
              <div className="rounded-xl border border-border overflow-hidden">
                {visibleEntries.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Semester</TableHead>
                        <TableHead>Sec</TableHead>
                        <TableHead>Day</TableHead>
                        <TableHead>Class Time</TableHead>
                        <TableHead>Course</TableHead>
                        <TableHead>Teacher</TableHead>
                        <TableHead>Room</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visibleEntries.map((item) => (
                        <TableRow
                          key={item.id}
                          data-state={editingId === item.id ? 'selected' : undefined}
                        >
                          <TableCell>
                            <Badge variant="outline">{item.semester}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{item.section || '-'}</Badge>
                          </TableCell>
                          <TableCell className="text-xs">{item.day || '-'}</TableCell>
                          <TableCell className="whitespace-nowrap text-xs font-medium">
                            {item.classTime}
                          </TableCell>
                          <TableCell className="font-medium">{item.courseName}</TableCell>
                          <TableCell className="text-muted-foreground">{item.teacherName}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{item.roomNumber}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={item.roomType === 'Lab' ? 'secondary' : 'outline'}>
                              {item.roomType || 'Class'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(item)}
                              title="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="text-muted-foreground hover:text-destructive"
                              onClick={() => handleDelete(item.id)}
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="py-16 text-center text-sm text-muted-foreground">
                    No classes added yet
                  </div>
                )}
              </div>
            </CardContent>

            <CardFooter className="justify-end border-t border-border pt-4">
              <Button
                type="button"
                onClick={handleDownloadPdf}
                disabled={visibleEntries.length === 0}
              >
                <Download className="h-4 w-4" />
                Download PDF
              </Button>
            </CardFooter>
          </Card>
        </main>
          )}
        </div>
      )}

      {/* Confirm Clear All Modal */}
      <Dialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
        <DialogContent onClose={() => setConfirmClearOpen(false)} className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Clear all routine entries?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will permanently delete all {entries.length} scheduled entries from NeonDB.
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmClearOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={handleConfirmClearAll}>
              Delete All
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
