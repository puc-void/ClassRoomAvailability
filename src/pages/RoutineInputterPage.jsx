import { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import AdminLoginPanel from '../components/AdminLoginPanel.jsx';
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
  const [semester, setSemester] = useState('Semester 1');
  const [section, setSection] = useState(SEMESTER_SECTIONS['Semester 1'][0]);
  const [day, setDay] = useState('Saturday');
  const [timeFrom, setTimeFrom] = useState(TIME_POINTS[0]);
  const [timeTo, setTimeTo] = useState(TIME_POINTS[3]); // default 8:30 AM - 10:00 AM
  const [courseName, setCourseName] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  // Preview filters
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

  // Evaluate all rooms for the currently selected Day + TimeFrom..TimeTo
  // (excludes the entry currently being edited so editing doesn't conflict with itself)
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

  const availableRoomsCount = useMemo(
    () => roomStatuses.filter((r) => r.isAvailable).length,
    [roomStatuses]
  );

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
      setError('Please fill in Course Name, Course Teacher, and Room Number.');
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
        `Room ${trimmedRoom} is occupied on ${day} (${formatTime12(
          firstOcc.startMin
        )} – ${formatTime12(firstOcc.endMin)}) by ${firstOcc.course} (${firstOcc.section}).`
      );
      return;
    }

    const classTime = `${timeFrom} - ${timeTo}`;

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
        });
      }
      resetForm();
    } catch (err) {
      setError(err.message || 'Could not save entry.');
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

  function handleClearAll() {
    onClearEntries();
    resetForm();
  }

  function handleDownloadPdf() {
    if (visibleEntries.length === 0) return;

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
        ['Semester', 'Section', 'Day', 'Class Time', 'Course Name', 'Course Teacher', 'Room Number'],
      ],
      body: visibleEntries.map((item) => [
        item.semester,
        item.section || '-',
        item.day || '-',
        item.classTime,
        item.courseName,
        item.teacherName,
        item.roomNumber,
      ]),
      styles: {
        font: 'helvetica',
        fontSize: 10,
        cellPadding: 8,
        textColor: [30, 41, 59],
      },
      headStyles: {
        fillColor: [59, 130, 246],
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
    <div className="app-shell">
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
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
          </div>
          <div>
            <h1>Routine Inputter</h1>
            <p className="subtitle">
              Add classes with live room availability checks &middot; {availableRoomsCount}/
              {roomStatuses.length} rooms free on {day} ({timeFrom} – {timeTo}) &middot;{' '}
              <span className={dbStatus === 'connected' ? 'ri-db-ok' : 'ri-db-local'}>
                {dbStatus === 'connected'
                  ? 'NeonDB Connected'
                  : dbStatus === 'loading'
                    ? 'Loading NeonDB...'
                    : 'NeonDB Disconnected'}
              </span>
            </p>
          </div>
        </div>

        <div className="header-actions">
          {adminUser && (
            <div className="ri-admin-chip">
              <span>Admin: {adminUser}</span>
              <button type="button" className="ri-logout-btn" onClick={onLogout}>
                Logout
              </button>
            </div>
          )}

          <nav className="page-nav" aria-label="Primary pages">
            <button
              type="button"
              className={`page-nav-btn ${activePage === 'home' ? 'active' : ''}`}
              onClick={() => setActivePage('home')}
            >
              Room Availability
            </button>
            <button
              type="button"
              className={`page-nav-btn ${activePage === 'inputter' ? 'active' : ''}`}
              onClick={() => setActivePage('inputter')}
            >
              Routine Inputter
              {entries.length > 0 && <span className="nav-badge">{entries.length}</span>}
            </button>
          </nav>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            title="Toggle Light/Dark theme"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? (
              <svg
                className="sun-icon"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {authChecking ? (
        <div className="ri-login-wrap">
          <div className="ri-card ri-login-card">
            <p className="ri-hint">Checking admin session...</p>
          </div>
        </div>
      ) : !adminUser ? (
        <AdminLoginPanel onLogin={onLogin} />
      ) : (
        <main className="ri-workspace">
        {/* Left Panel: Routine Input Form */}
        <section className="ri-card ri-form-card" aria-label="Add Class Routine Entry">
          <div className="ri-card-header">
            <h2>{editingId ? 'Edit Class' : 'Add Class'}</h2>
            {editingId && (
              <button type="button" className="ri-btn-ghost" onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="ri-form-row">
              <div className="ri-form-group">
                <label htmlFor="semesterSelect">Semester</label>
                <select
                  id="semesterSelect"
                  value={semester}
                  onChange={(e) => handleSemesterChange(e.target.value)}
                >
                  {SEMESTERS.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ri-form-group">
                <label htmlFor="sectionSelect">Section</label>
                <select
                  id="sectionSelect"
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                >
                  {sectionOptions.map((sec) => (
                    <option key={sec} value={sec}>
                      Section {sec}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="ri-form-group">
              <label htmlFor="daySelect">Day</label>
              <select
                id="daySelect"
                value={day}
                onChange={(e) => setDay(e.target.value)}
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="ri-form-row">
              <div className="ri-form-group">
                <label htmlFor="timeFromSelect">Time From</label>
                <select
                  id="timeFromSelect"
                  value={timeFrom}
                  onChange={(e) => handleTimeFromChange(e.target.value)}
                >
                  {fromOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ri-form-group">
                <label htmlFor="timeToSelect">Time To</label>
                <select
                  id="timeToSelect"
                  value={timeTo}
                  onChange={(e) => setTimeTo(e.target.value)}
                >
                  {toOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="ri-form-group">
              <label htmlFor="courseNameInput">Course Name</label>
              <input
                id="courseNameInput"
                type="text"
                placeholder="e.g. CSE 101 - Structured Programming"
                value={courseName}
                onChange={(e) => {
                  setCourseName(e.target.value);
                  if (error) setError('');
                }}
                autoComplete="off"
              />
            </div>

            <div className="ri-form-group">
              <label htmlFor="teacherNameInput">Course Teacher</label>
              <input
                id="teacherNameInput"
                type="text"
                placeholder="e.g. Dr. Md. Rahman"
                value={teacherName}
                onChange={(e) => {
                  setTeacherName(e.target.value);
                  if (error) setError('');
                }}
                autoComplete="off"
              />
            </div>

            <div className="ri-form-group">
              <label htmlFor="roomNumberInput">Room Number</label>
              <input
                id="roomNumberInput"
                type="text"
                placeholder="Type or pick a room below (e.g. 404, 601)"
                value={roomNumber}
                onChange={(e) => {
                  setRoomNumber(e.target.value);
                  if (error) setError('');
                }}
                autoComplete="off"
              />

              {/* Live Room Status Banner */}
              {typedRoomStatus && (
                <div
                  className={`ri-room-banner ${
                    typedRoomStatus.isAvailable ? 'ri-banner-free' : 'ri-banner-busy'
                  }`}
                >
                  {typedRoomStatus.isAvailable ? (
                    <>
                      <strong>Available:</strong> Room {typedRoomStatus.id} is free on {day} (
                      {timeFrom} – {timeTo}).
                    </>
                  ) : (
                    <>
                      <strong>Occupied:</strong> Room {typedRoomStatus.id} has{' '}
                      {typedRoomStatus.occupying
                        .map(
                          (occ) =>
                            `${occ.course} (${occ.section}${
                              occ.teacher ? `, ${occ.teacher}` : ''
                            }, ${formatTime12(occ.startMin)}–${formatTime12(occ.endMin)})`
                        )
                        .join('; ')}
                      .
                    </>
                  )}
                </div>
              )}

              {/* Quick-pick room chips synced with Home Page rooms */}
              <div className="ri-quick-rooms">
                <span className="ri-quick-label">
                  Rooms on {day} ({timeFrom} – {timeTo}):
                </span>
                <div className="ri-chips-wrap">
                  {roomStatuses.map((room) => {
                    const isSelected =
                      roomNumber.trim().toLowerCase() === room.id.toLowerCase();
                    return (
                      <button
                        key={room.id}
                        type="button"
                        className={`ri-chip ${
                          room.isAvailable ? 'ri-chip-free' : 'ri-chip-busy'
                        } ${isSelected ? 'ri-chip-selected' : ''}`}
                        onClick={() => {
                          setRoomNumber(room.id);
                          if (error) setError('');
                        }}
                        title={
                          room.isAvailable
                            ? `Room ${room.id} (${room.type}) is Available`
                            : `Occupied: ${room.occupying
                                .map((o) => `${o.course} (${o.section})`)
                                .join(', ')}`
                        }
                      >
                        <span className="ri-chip-dot" aria-hidden="true" />
                        {room.id}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {error && (
              <p className="ri-form-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="ri-btn-primary">
              {editingId ? 'Update Class' : 'Add to Routine'}
            </button>
          </form>
        </section>

        {/* Right Panel: Live One-Line Preview + Download PDF */}
        <section className="ri-card ri-preview-card" aria-label="Routine Preview">
          <div className="ri-card-header ri-preview-header">
            <div>
              <h2>Routine Preview</h2>
              <p className="ri-hint">
                Each added class appears on one line below and updates the Home Page automatically.
              </p>
            </div>
            <div className="ri-preview-controls">
              <select
                aria-label="Filter by semester"
                value={filterSemester}
                onChange={(e) => handleFilterSemesterChange(e.target.value)}
              >
                <option value="ALL">All Semesters</option>
                {SEMESTERS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by section"
                value={filterSection}
                onChange={(e) => setFilterSection(e.target.value)}
              >
                <option value="ALL">All Sections</option>
                {filterSectionOptions.map((sec) => (
                  <option key={sec} value={sec}>
                    Section {sec}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by day"
                value={filterDay}
                onChange={(e) => setFilterDay(e.target.value)}
              >
                <option value="ALL">All Days</option>
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="ri-btn-ghost ri-btn-danger-text"
                onClick={handleClearAll}
                disabled={entries.length === 0}
              >
                Clear All
              </button>
            </div>
          </div>

          <div className="ri-table-wrapper">
            {visibleEntries.length > 0 ? (
              <table className="ri-table">
                <thead>
                  <tr>
                    <th>Semester</th>
                    <th>Section</th>
                    <th>Day</th>
                    <th>Class Time</th>
                    <th>Course Name</th>
                    <th>Course Teacher</th>
                    <th>Room No.</th>
                    <th className="ri-actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleEntries.map((item) => (
                    <tr key={item.id} className={editingId === item.id ? 'ri-editing-row' : ''}>
                      <td>
                        <span className="ri-sem-pill">{item.semester}</span>
                      </td>
                      <td>
                        <span className="ri-sec-pill">{item.section || '-'}</span>
                      </td>
                      <td>{item.day || '-'}</td>
                      <td className="ri-time-cell">{item.classTime}</td>
                      <td className="ri-course-cell">{item.courseName}</td>
                      <td>{item.teacherName}</td>
                      <td>
                        <span className="ri-room-pill">{item.roomNumber}</span>
                      </td>
                      <td className="ri-actions-col">
                        <div className="ri-row-actions">
                          <button
                            type="button"
                            className="ri-icon-btn"
                            onClick={() => handleEdit(item)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="ri-icon-btn ri-icon-btn-danger"
                            onClick={() => handleDelete(item.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="ri-empty-state">
                <p className="ri-empty-title">
                  {entries.length === 0
                    ? 'No custom classes added yet'
                    : 'No classes match the selected filters'}
                </p>
                <p className="ri-empty-desc">
                  Add a class on the left—it will appear here and immediately mark that room as
                  occupied on the Room Availability Home Page.
                </p>
              </div>
            )}
          </div>

          <div className="ri-preview-footer">
            <button
              type="button"
              className="ri-btn-download"
              onClick={handleDownloadPdf}
              disabled={visibleEntries.length === 0}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Download PDF
            </button>
          </div>
        </section>
      </main>
      )}
    </div>
  );
}

