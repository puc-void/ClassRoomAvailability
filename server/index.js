import 'dotenv/config';
import crypto from 'node:crypto';
import dns from 'node:dns';
import net from 'node:net';
import express from 'express';
import { neon } from '@neondatabase/serverless';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dns.setDefaultResultOrder('ipv4first');
if (typeof net.setDefaultAutoSelectFamilyAttemptTimeout === 'function') {
  net.setDefaultAutoSelectFamilyAttemptTimeout(5000);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(express.json());

let sql = null;
let tablesReady = false;

function getSql() {
  if (!process.env.DATABASE_URL) {
    return null;
  }
  if (!sql) {
    sql = neon(process.env.DATABASE_URL);
  }
  return sql;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, keyHex] = (storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

async function ensureTables() {
  const db = getSql();
  if (!db) return false;
  if (tablesReady) return true;

  await db`
    CREATE TABLE IF NOT EXISTS routine_entries (
      id TEXT PRIMARY KEY,
      semester TEXT NOT NULL,
      section TEXT NOT NULL,
      day TEXT NOT NULL,
      time_from TEXT NOT NULL,
      time_to TEXT NOT NULL,
      class_time TEXT NOT NULL,
      course_name TEXT NOT NULL,
      teacher_name TEXT NOT NULL,
      room_number TEXT NOT NULL,
      room_type TEXT NOT NULL DEFAULT 'Class',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await db`
    ALTER TABLE routine_entries
    ADD COLUMN IF NOT EXISTS room_type TEXT NOT NULL DEFAULT 'Class';
  `;

  await db`
    CREATE TABLE IF NOT EXISTS admins (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await db`
    CREATE TABLE IF NOT EXISTS admin_sessions (
      token TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    );
  `;

  // Seed default admin if none exists
  const existingAdmins = await db`SELECT id FROM admins LIMIT 1;`;
  if (existingAdmins.length === 0) {
    const defaultUser = process.env.ADMIN_USERNAME || 'admin';
    const defaultPass = process.env.ADMIN_PASSWORD || 'admin123';
    const passwordHash = hashPassword(defaultPass);
    await db`
      INSERT INTO admins (username, password_hash)
      VALUES (${defaultUser}, ${passwordHash})
      ON CONFLICT (username) DO NOTHING;
    `;
  }

  tablesReady = true;
  return true;
}

function extractBearerToken(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim() || null;
}

async function getAuthenticatedAdmin(req) {
  const token = extractBearerToken(req);
  if (!token) return null;
  const ready = await ensureTables();
  if (!ready) return null;
  const db = getSql();
  const rows = await db`
    SELECT username, expires_at
    FROM admin_sessions
    WHERE token = ${token} AND expires_at > NOW()
    LIMIT 1;
  `;
  return rows[0] ? { token, username: rows[0].username } : null;
}

async function requireAdmin(req, res, next) {
  try {
    const admin = await getAuthenticatedAdmin(req);
    if (!admin) {
      return res.status(401).json({ error: 'Admin login required.' });
    }
    req.admin = admin;
    return next();
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

function mapRow(row) {
  return {
    id: row.id,
    semester: row.semester,
    section: row.section,
    day: row.day,
    timeFrom: row.time_from,
    timeTo: row.time_to,
    classTime: row.class_time,
    courseName: row.course_name,
    teacherName: row.teacher_name,
    roomNumber: row.room_number,
    roomType: row.room_type || 'Class',
  };
}

app.get('/api/health', async (_req, res) => {
  if (!process.env.DATABASE_URL) {
    return res.json({ ok: true, connected: false, reason: 'DATABASE_URL not set' });
  }
  try {
    await ensureTables();
    return res.json({ ok: true, connected: true });
  } catch (err) {
    return res.status(500).json({ ok: false, connected: false, error: err.message });
  }
});

// Auth routes
app.get('/api/auth/me', async (req, res) => {
  try {
    const admin = await getAuthenticatedAdmin(req);
    if (!admin) {
      return res.json({ authenticated: false });
    }
    return res.json({ authenticated: true, username: admin.username });
  } catch (err) {
    return res.status(500).json({ authenticated: false, error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const ready = await ensureTables();
    if (!ready) {
      return res.status(503).json({ error: 'DATABASE_URL is not configured in .env' });
    }
    const username = (req.body?.username || '').trim();
    const password = req.body?.password || '';
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const db = getSql();
    const rows = await db`
      SELECT username, password_hash
      FROM admins
      WHERE username = ${username}
      LIMIT 1;
    `;
    if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    await db`
      INSERT INTO admin_sessions (token, username, expires_at)
      VALUES (${token}, ${rows[0].username}, NOW() + INTERVAL '7 days');
    `;

    return res.json({ ok: true, token, username: rows[0].username });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  try {
    const token = extractBearerToken(req);
    if (token && process.env.DATABASE_URL) {
      await ensureTables();
      const db = getSql();
      await db`DELETE FROM admin_sessions WHERE token = ${token};`;
    }
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Public read route for Room Availability & Preview
app.get('/api/entries', async (_req, res) => {
  try {
    const ready = await ensureTables();
    if (!ready) {
      return res.status(503).json({ error: 'DATABASE_URL is not configured in .env' });
    }
    const db = getSql();
    const rows = await db`
      SELECT id, semester, section, day, time_from, time_to, class_time, course_name, teacher_name, room_number, room_type
      FROM routine_entries
      ORDER BY created_at ASC;
    `;
    return res.json(rows.map(mapRow));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Protected admin write routes
app.post('/api/entries', requireAdmin, async (req, res) => {
  try {
    const {
      id,
      semester,
      section,
      day,
      timeFrom,
      timeTo,
      classTime,
      courseName,
      teacherName,
      roomNumber,
      roomType,
    } = req.body;

    if (!id || !semester || !section || !day || !timeFrom || !timeTo || !courseName || !teacherName || !roomNumber) {
      return res.status(400).json({ error: 'Missing required routine entry fields.' });
    }

    const normalizedType = roomType === 'Lab' ? 'Lab' : 'Class';
    const db = getSql();
    const rows = await db`
      INSERT INTO routine_entries (
        id, semester, section, day, time_from, time_to, class_time, course_name, teacher_name, room_number, room_type
      ) VALUES (
        ${id}, ${semester}, ${section}, ${day}, ${timeFrom}, ${timeTo}, ${classTime}, ${courseName}, ${teacherName}, ${roomNumber}, ${normalizedType}
      )
      RETURNING id, semester, section, day, time_from, time_to, class_time, course_name, teacher_name, room_number, room_type;
    `;
    return res.status(201).json(mapRow(rows[0]));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/entries/bulk', requireAdmin, async (req, res) => {
  try {
    const items = Array.isArray(req.body?.entries) ? req.body.entries : [];
    const db = getSql();
    const inserted = [];
    for (const item of items) {
      if (!item.id || !item.semester || !item.day || !item.timeFrom || !item.timeTo || !item.courseName || !item.teacherName || !item.roomNumber) {
        continue;
      }
      const normalizedType = item.roomType === 'Lab' ? 'Lab' : 'Class';
      const rows = await db`
        INSERT INTO routine_entries (
          id, semester, section, day, time_from, time_to, class_time, course_name, teacher_name, room_number, room_type
        ) VALUES (
          ${item.id}, ${item.semester}, ${item.section || 'A'}, ${item.day}, ${item.timeFrom}, ${item.timeTo}, ${item.classTime || `${item.timeFrom} - ${item.timeTo}`}, ${item.courseName}, ${item.teacherName}, ${item.roomNumber}, ${normalizedType}
        )
        ON CONFLICT (id) DO NOTHING
        RETURNING id, semester, section, day, time_from, time_to, class_time, course_name, teacher_name, room_number, room_type;
      `;
      if (rows[0]) inserted.push(mapRow(rows[0]));
    }
    return res.status(201).json(inserted);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.put('/api/entries/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      semester,
      section,
      day,
      timeFrom,
      timeTo,
      classTime,
      courseName,
      teacherName,
      roomNumber,
      roomType,
    } = req.body;

    const normalizedType = roomType === 'Lab' ? 'Lab' : 'Class';
    const db = getSql();
    const rows = await db`
      UPDATE routine_entries
      SET
        semester = ${semester},
        section = ${section},
        day = ${day},
        time_from = ${timeFrom},
        time_to = ${timeTo},
        class_time = ${classTime},
        course_name = ${courseName},
        teacher_name = ${teacherName},
        room_number = ${roomNumber},
        room_type = ${normalizedType}
      WHERE id = ${id}
      RETURNING id, semester, section, day, time_from, time_to, class_time, course_name, teacher_name, room_number, room_type;
    `;

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Entry not found.' });
    }
    return res.json(mapRow(rows[0]));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/entries/:id', requireAdmin, async (req, res) => {
  try {
    const db = getSql();
    await db`DELETE FROM routine_entries WHERE id = ${req.params.id};`;
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/entries', requireAdmin, async (_req, res) => {
  try {
    const db = getSql();
    await db`DELETE FROM routine_entries;`;
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/rooms/:roomNumber/type', requireAdmin, async (req, res) => {
  try {
    const roomNumber = decodeURIComponent(req.params.roomNumber || '').trim();
    const roomType = req.body?.roomType === 'Lab' ? 'Lab' : 'Class';
    if (!roomNumber) {
      return res.status(400).json({ error: 'Room number is required.' });
    }
    const db = getSql();
    await db`
      UPDATE routine_entries
      SET room_type = ${roomType}
      WHERE LOWER(TRIM(room_number)) = LOWER(${roomNumber});
    `;
    return res.json({ ok: true, roomNumber, roomType });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

if (process.env.NODE_ENV === 'production') {
  const distDir = path.resolve(__dirname, '../dist');
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.send(
      `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>NeonDB API Server</title>

<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: 'Inter', sans-serif;
    min-height: 100vh;
    background: #080d18;
    color: #f1f5f9;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    overflow-x: hidden;
}

body::before {
    content: "";
    position: fixed;
    width: 500px;
    height: 500px;
    background: #00e5a0;
    filter: blur(180px);
    opacity: 0.09;
    top: -200px;
    right: -100px;
    pointer-events: none;
}

.container {
    width: 100%;
    max-width: 760px;
    position: relative;
}

.header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 55px;
}

.brand {
    display: flex;
    align-items: center;
    gap: 12px;
}

.logo {
    width: 43px;
    height: 43px;
    border-radius: 12px;
    background: linear-gradient(135deg, #00e5a0, #00a878);
    display: grid;
    place-items: center;
    color: #07140f;
    font-size: 23px;
    font-weight: 800;
}

.brand h3 {
    font-size: 17px;
    font-weight: 700;
}

.brand p {
    font-size: 11px;
    color: #64748b;
    margin-top: 4px;
}

.status {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #34d399;
    background: #0b2822;
    border: 1px solid #145c48;
    border-radius: 30px;
    padding: 9px 14px;
    font-size: 12px;
    font-weight: 600;
}

.dot {
    width: 7px;
    height: 7px;
    background: #34d399;
    border-radius: 50%;
    box-shadow: 0 0 10px #34d399;
}

.hero {
    text-align: center;
    margin-bottom: 42px;
}

.hero-icon {
    font-size: 48px;
    margin-bottom: 22px;
}

.hero h1 {
    font-size: clamp(30px, 6vw, 45px);
    font-weight: 800;
    letter-spacing: -1.8px;
    margin-bottom: 14px;
}

.hero h1 span {
    color: #34d399;
}

.hero p {
    color: #94a3b8;
    font-size: 14px;
    line-height: 1.8;
}

.dashboard {
    background: #101827;
    border: 1px solid #253248;
    border-radius: 18px;
    padding: 25px;
    box-shadow: 0 20px 70px #00000040;
}

.section-title {
    font-size: 13px;
    color: #94a3b8;
    font-weight: 600;
    margin-bottom: 17px;
}

.endpoint {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    padding: 17px;
    background: #151f30;
    border: 1px solid #29364a;
    border-radius: 12px;
    margin-bottom: 12px;
    text-decoration: none;
    color: white;
    transition: .2s;
}

.endpoint:hover {
    border-color: #34d399;
    background: #192b32;
    transform: translateY(-2px);
}

.endpoint-info {
    display: flex;
    align-items: center;
    gap: 13px;
}

.endpoint-icon {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    background: #19372f;
    color: #34d399;
    display: grid;
    place-items: center;
    font-size: 18px;
}

.endpoint h4 {
    font-size: 13px;
    margin-bottom: 5px;
}

.endpoint p {
    font-size: 11px;
    color: #64748b;
}

.arrow {
    color: #64748b;
    font-size: 19px;
}

.method {
    color: #34d399;
    font-size: 10px;
    font-weight: 700;
    background: #19372f;
    padding: 6px 9px;
    border-radius: 5px;
}

.footer {
    text-align: center;
    margin-top: 28px;
    color: #64748b;
    font-size: 11px;
}

.footer span {
    color: #34d399;
}

@media(max-width: 480px) {
    .header { margin-bottom: 42px; }
    .dashboard { padding: 17px; }
    .endpoint { padding: 13px; }
    .brand h3 { font-size: 14px; }
}
</style>
</head>

<body>

<div class="container">

    <header class="header">
        <div class="brand">
            <div class="logo">N</div>
            <div>
                <h3>NeonDB API</h3>
                <p>BACKEND MANAGEMENT</p>
            </div>
        </div>

        <div class="status">
            <span class="dot"></span>
            Operational
        </div>
    </header>

    <main>
        <section class="hero">
            <div class="hero-icon">⚡</div>
            <h1>API Server is <span>Running.</span></h1>
            <p>
                Your backend is up and running successfully.<br>
                Everything is ready. Start building something amazing.
            </p>
        </section>

        <section class="dashboard">
            <div class="section-title">QUICK ACCESS</div>

            <a class="endpoint" href="http://localhost:5173">
                <div class="endpoint-info">
                    <div class="endpoint-icon">◈</div>
                    <div>
                        <h4>Frontend Application</h4>
                        <p>Open your web application</p>
                    </div>
                </div>
                <span class="arrow">↗</span>
            </a>

            <a class="endpoint" href="/api/health">
                <div class="endpoint-info">
                    <div class="endpoint-icon">♥</div>
                    <div>
                        <h4>Health Check</h4>
                        <p>/api/health</p>
                    </div>
                </div>
                <span class="method">GET</span>
            </a>

            <a class="endpoint" href="/api/entries">
                <div class="endpoint-info">
                    <div class="endpoint-icon">⌘</div>
                    <div>
                        <h4>API Entries</h4>
                        <p>/api/entries</p>
                    </div>
                </div>
                <span class="method">GET</span>
            </a>
        </section>
    </main>

    <footer class="footer">
        Powered by <span>NeonDB</span> · Backend API Dashboard
    </footer>

</div>

</body>
</html>
`
    );
  });
}

app.listen(PORT, () => {
  console.log(`NeonDB API server running on http://localhost:${PORT}`);
});
