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
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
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
      SELECT id, semester, section, day, time_from, time_to, class_time, course_name, teacher_name, room_number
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
    } = req.body;

    if (!id || !semester || !section || !day || !timeFrom || !timeTo || !courseName || !teacherName || !roomNumber) {
      return res.status(400).json({ error: 'Missing required routine entry fields.' });
    }

    const db = getSql();
    const rows = await db`
      INSERT INTO routine_entries (
        id, semester, section, day, time_from, time_to, class_time, course_name, teacher_name, room_number
      ) VALUES (
        ${id}, ${semester}, ${section}, ${day}, ${timeFrom}, ${timeTo}, ${classTime}, ${courseName}, ${teacherName}, ${roomNumber}
      )
      RETURNING id, semester, section, day, time_from, time_to, class_time, course_name, teacher_name, room_number;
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
      const rows = await db`
        INSERT INTO routine_entries (
          id, semester, section, day, time_from, time_to, class_time, course_name, teacher_name, room_number
        ) VALUES (
          ${item.id}, ${item.semester}, ${item.section || 'A'}, ${item.day}, ${item.timeFrom}, ${item.timeTo}, ${item.classTime || `${item.timeFrom} - ${item.timeTo}`}, ${item.courseName}, ${item.teacherName}, ${item.roomNumber}
        )
        ON CONFLICT (id) DO NOTHING
        RETURNING id, semester, section, day, time_from, time_to, class_time, course_name, teacher_name, room_number;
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
    } = req.body;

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
        room_number = ${roomNumber}
      WHERE id = ${id}
      RETURNING id, semester, section, day, time_from, time_to, class_time, course_name, teacher_name, room_number;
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

if (process.env.NODE_ENV === 'production') {
  const distDir = path.resolve(__dirname, '../dist');
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.send(
      '<h2>NeonDB API Server is running</h2><p>Open the app at <a href="http://localhost:5173">http://localhost:5173</a></p><p>Health check: <a href="/api/health">/api/health</a> | Entries: <a href="/api/entries">/api/entries</a></p>'
    );
  });
}

app.listen(PORT, () => {
  console.log(`NeonDB API server running on http://localhost:${PORT}`);
});
