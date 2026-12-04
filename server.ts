import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import ExcelJS from 'exceljs';
import {
  createSeedActivities,
  createSeedMembers,
  createSeedOrgProfile,
} from './src/data/seedData.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.resolve(DATA_DIR, 'organization.json');

interface AdminCredential {
  salt: string;
  hash: string;
  createdAt: string;
}

interface StoredOrgProfile {
  name: string;
  fullName: string;
  tagline: string;
  logoUrl: string;
  background: string;
  vision: string;
  missions: string[];
  kabinetName: string;
  kabinetPhotoUrl: string;
  heroPhotoUrl: string;
  address: string;
  email: string;
  instagram: string;
  registrationOpen: boolean;
  registrationTitle: string;
  registrationPeriod: string;
  registrationInfo: string;
}

interface StoredMember {
  id: string;
  nio: string;
  nama: string;
  alamat: string;
  asalParoki: string;
  angkatan: string;
  divisi: string;
  jabatan: string;
  fotoUrl: string;
  urutan: number;
  tanggalLahir: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan' | '';
  agama: string;
  noHp: string;
  sosialMedia: string;
  statusPekerjaan: string;
  statusKeaktifan: 'Aktif' | 'Alumni';
  updatedAt: string;
}

interface StoredActivity {
  id: string;
  judul: string;
  kategori: 'Tahunan' | 'Kerohanian' | 'Sosial' | 'Minat & Bakat' | 'Eksternal';
  tanggal: string;
  lokasi: string;
  divisiPenanggungJawab: string;
  ringkasan: string;
  deskripsi: string;
  fotoUrl: string;
  isTahunan: boolean;
  peserta: string;
}

interface StoredRegistration {
  id: string;
  nama: string;
  tanggalLahir: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  agama: string;
  nio: string;
  noHp: string;
  alamat: string;
  asalParoki: string;
  angkatan: string;
  sosialMedia: string;
  statusPekerjaan: string;
  pilihanDivisi: string;
  motivasi: string;
  statusSeleksi: 'Menunggu' | 'Diterima' | 'Cadangan';
  createdAt: string;
}

interface DatabaseState {
  adminCredential: AdminCredential | null;
  orgProfile: StoredOrgProfile;
  members: StoredMember[];
  activities: StoredActivity[];
  registrations: StoredRegistration[];
}

function createSeedDatabase(): DatabaseState {
  return {
    adminCredential: null,
    orgProfile: createSeedOrgProfile(),
    members: createSeedMembers(),
    activities: createSeedActivities(),
    registrations: [],
  };
}

function loadDatabase(): DatabaseState {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseState;
    if (!parsed.orgProfile || parsed.orgProfile.name === 'KMK St. Albertus') {
      parsed.orgProfile = createSeedOrgProfile();
      fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf8');
    } else if (!parsed.orgProfile.logoUrl) {
      parsed.orgProfile.logoUrl = createSeedOrgProfile().logoUrl;
      fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf8');
    }
    return parsed;
  } catch {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

let db: DatabaseState = loadDatabase();

function saveDatabase() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

// Session signing key (never hardcoded; fallback to fresh random bytes per server run)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function verifyPassword(password: string): boolean {
  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    const a = crypto.createHash('sha256').update(password).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  if (!db.adminCredential) {
    return false;
  }
  const derived = crypto.scryptSync(password, db.adminCredential.salt, 64);
  const stored = Buffer.from(db.adminCredential.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function createSessionToken(): string {
  const payloadObj = {
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + 12 * 60 * 60 * 1000,
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string | undefined): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    if (decoded.role !== 'admin') return false;
    if (!decoded.exp || decoded.exp < Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}

function extractBearerToken(req: express.Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = extractBearerToken(req);
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: 'Sesi admin tidak valid atau telah berakhir. Silakan login terlebih dahulu.' });
    return;
  }
  next();
}

function cleanString(val: unknown, maxLen = 300): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeImageUrl(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) return trimmed.slice(0, 500);
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.slice(0, 2_000_000);
  }
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'https:' || u.protocol === 'http:') {
      return u.toString().slice(0, 1000);
    }
  } catch {
    return '';
  }
  return '';
}

function toPublicAlumni(m: StoredMember) {
  return {
    id: m.id,
    nio: m.nio,
    nama: m.nama,
    alamat: m.alamat,
    asalParoki: m.asalParoki,
    angkatan: m.angkatan,
  };
}

function toPublicPengurus(m: StoredMember) {
  return {
    id: m.id,
    nio: m.nio,
    nama: m.nama,
    alamat: m.alamat,
    asalParoki: m.asalParoki,
    angkatan: m.angkatan,
    divisi: m.divisi,
    jabatan: m.jabatan,
    fotoUrl: m.fotoUrl,
    urutan: m.urutan,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Auth status
  app.get('/api/auth/status', (req, res) => {
    const envSet = getEnvPasscode().length > 0;
    const configured = envSet || Boolean(db.adminCredential);
    const authenticated = verifySessionToken(extractBearerToken(req));
    res.json({ configured, authenticated, envConfigured: envSet });
  });

  // Admin login (uses preset ADMIN_PASSCODE in Secrets/env; never self-registered via UI)
  app.post('/api/auth/login', (req, res) => {
    const envSet = getEnvPasscode().length > 0;
    if (!envSet && !db.adminCredential) {
      res.status(503).json({
        error: 'Kata sandi admin belum diatur. Tambahkan ADMIN_PASSCODE pada menu Secrets server.',
      });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!password || !verifyPassword(password)) {
      res.status(401).json({ error: 'Kata sandi admin salah.' });
      return;
    }
    const token = createSessionToken();
    res.json({ token });
  });

  // Public bootstrap (strictly filters out sensitive PII!)
  app.get('/api/public/bootstrap', (_req, res) => {
    const pengurus = db.members
      .filter((m) => m.divisi && m.jabatan)
      .sort((a, b) => a.urutan - b.urutan)
      .map(toPublicPengurus);

    const alumni = db.members
      .filter((m) => m.statusKeaktifan === 'Alumni')
      .map(toPublicAlumni);

    res.json({
      orgProfile: db.orgProfile,
      pengurus,
      alumni,
      activities: db.activities,
    });
  });

  // Public annual registration submission
  app.post('/api/public/registrations', (req, res) => {
    if (!db.orgProfile.registrationOpen) {
      res.status(403).json({ error: 'Pendaftaran kepengurusan tahunan sedang ditutup.' });
      return;
    }
    const body = req.body || {};
    const nama = cleanString(body.nama, 120);
    const noHp = cleanString(body.noHp, 40);
    const asalParoki = cleanString(body.asalParoki, 120);
    const angkatan = cleanString(body.angkatan, 30);
    const pilihanDivisi = cleanString(body.pilihanDivisi, 80);

    if (!nama || !noHp || !asalParoki || !angkatan || !pilihanDivisi) {
      res.status(400).json({ error: 'Mohon lengkapi nama, nomor HP, asal paroki, angkatan, dan pilihan divisi.' });
      return;
    }

    const jenisKelamin = body.jenisKelamin === 'Perempuan' ? 'Perempuan' : 'Laki-laki';
    const submission: StoredRegistration = {
      id: `reg-${crypto.randomUUID().slice(0, 8)}`,
      nama,
      tanggalLahir: cleanString(body.tanggalLahir, 30),
      jenisKelamin,
      agama: cleanString(body.agama, 50) || 'Katolik',
      nio: cleanString(body.nio, 40) || 'Calon Baru',
      noHp,
      alamat: cleanString(body.alamat, 240),
      asalParoki,
      angkatan,
      sosialMedia: cleanString(body.sosialMedia, 120),
      statusPekerjaan: cleanString(body.statusPekerjaan, 140) || 'Mahasiswa',
      pilihanDivisi,
      motivasi: cleanString(body.motivasi, 1000),
      statusSeleksi: 'Menunggu',
      createdAt: new Date().toISOString(),
    };

    db.registrations.unshift(submission);
    saveDatabase();
    res.status(201).json({ id: submission.id, message: 'Pendaftaran berhasil dikirim.' });
  });

  // ADMIN ENDPOINTS (All strictly gated by requireAdmin)
  app.get('/api/admin/data', requireAdmin, (_req, res) => {
    res.json({
      orgProfile: db.orgProfile,
      members: db.members,
      activities: db.activities,
      registrations: db.registrations,
    });
  });

  app.put('/api/admin/profile', requireAdmin, (req, res) => {
    const b = req.body || {};
    const next: StoredOrgProfile = {
      name: cleanString(b.name, 100) || db.orgProfile.name,
      fullName: cleanString(b.fullName, 180) || db.orgProfile.fullName,
      tagline: cleanString(b.tagline, 220) || db.orgProfile.tagline,
      logoUrl: sanitizeImageUrl(b.logoUrl) || db.orgProfile.logoUrl,
      background: cleanString(b.background, 2500) || db.orgProfile.background,
      vision: cleanString(b.vision, 800) || db.orgProfile.vision,
      missions: Array.isArray(b.missions)
        ? b.missions.map((item: unknown) => cleanString(item, 400)).filter(Boolean).slice(0, 10)
        : db.orgProfile.missions,
      kabinetName: cleanString(b.kabinetName, 180) || db.orgProfile.kabinetName,
      kabinetPhotoUrl: sanitizeImageUrl(b.kabinetPhotoUrl) || db.orgProfile.kabinetPhotoUrl,
      heroPhotoUrl: sanitizeImageUrl(b.heroPhotoUrl) || db.orgProfile.heroPhotoUrl,
      address: cleanString(b.address, 240) || db.orgProfile.address,
      email: cleanString(b.email, 120) || db.orgProfile.email,
      instagram: cleanString(b.instagram, 100) || db.orgProfile.instagram,
      registrationOpen: Boolean(b.registrationOpen),
      registrationTitle: cleanString(b.registrationTitle, 180) || db.orgProfile.registrationTitle,
      registrationPeriod: cleanString(b.registrationPeriod, 120) || db.orgProfile.registrationPeriod,
      registrationInfo: cleanString(b.registrationInfo, 800) || db.orgProfile.registrationInfo,
    };
    db.orgProfile = next;
    saveDatabase();
    res.json({ orgProfile: db.orgProfile });
  });

  // Member & Alumni CRUD
  app.post('/api/admin/members', requireAdmin, (req, res) => {
    const b = req.body || {};
    const nama = cleanString(b.nama, 120);
    const nio = cleanString(b.nio, 50);
    if (!nama || !nio) {
      res.status(400).json({ error: 'NIO dan Nama wajib diisi.' });
      return;
    }
    const newMember: StoredMember = {
      id: `mem-${crypto.randomUUID().slice(0, 8)}`,
      nio,
      nama,
      alamat: cleanString(b.alamat, 240),
      asalParoki: cleanString(b.asalParoki, 120),
      angkatan: cleanString(b.angkatan, 30),
      divisi: cleanString(b.divisi, 60),
      jabatan: cleanString(b.jabatan, 80),
      fotoUrl: sanitizeImageUrl(b.fotoUrl),
      urutan: typeof b.urutan === 'number' && Number.isFinite(b.urutan) ? b.urutan : 10,
      tanggalLahir: cleanString(b.tanggalLahir, 30),
      jenisKelamin: b.jenisKelamin === 'Perempuan' ? 'Perempuan' : b.jenisKelamin === 'Laki-laki' ? 'Laki-laki' : '',
      agama: cleanString(b.agama, 50) || 'Katolik',
      noHp: cleanString(b.noHp, 40),
      sosialMedia: cleanString(b.sosialMedia, 120),
      statusPekerjaan: cleanString(b.statusPekerjaan, 140),
      statusKeaktifan: b.statusKeaktifan === 'Alumni' ? 'Alumni' : 'Aktif',
      updatedAt: new Date().toISOString(),
    };
    db.members.unshift(newMember);
    saveDatabase();
    res.status(201).json({ member: newMember });
  });

  app.put('/api/admin/members/:id', requireAdmin, (req, res) => {
    const idx = db.members.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Data anggota/alumni tidak ditemukan.' });
      return;
    }
    const b = req.body || {};
    const existing = db.members[idx];
    const updated: StoredMember = {
      ...existing,
      nio: cleanString(b.nio, 50) || existing.nio,
      nama: cleanString(b.nama, 120) || existing.nama,
      alamat: typeof b.alamat === 'string' ? cleanString(b.alamat, 240) : existing.alamat,
      asalParoki: typeof b.asalParoki === 'string' ? cleanString(b.asalParoki, 120) : existing.asalParoki,
      angkatan: typeof b.angkatan === 'string' ? cleanString(b.angkatan, 30) : existing.angkatan,
      divisi: typeof b.divisi === 'string' ? cleanString(b.divisi, 60) : existing.divisi,
      jabatan: typeof b.jabatan === 'string' ? cleanString(b.jabatan, 80) : existing.jabatan,
      fotoUrl: typeof b.fotoUrl === 'string' ? sanitizeImageUrl(b.fotoUrl) : existing.fotoUrl,
      urutan: typeof b.urutan === 'number' && Number.isFinite(b.urutan) ? b.urutan : existing.urutan,
      tanggalLahir: typeof b.tanggalLahir === 'string' ? cleanString(b.tanggalLahir, 30) : existing.tanggalLahir,
      jenisKelamin:
        b.jenisKelamin === 'Perempuan' || b.jenisKelamin === 'Laki-laki' || b.jenisKelamin === ''
          ? b.jenisKelamin
          : existing.jenisKelamin,
      agama: typeof b.agama === 'string' ? cleanString(b.agama, 50) : existing.agama,
      noHp: typeof b.noHp === 'string' ? cleanString(b.noHp, 40) : existing.noHp,
      sosialMedia: typeof b.sosialMedia === 'string' ? cleanString(b.sosialMedia, 120) : existing.sosialMedia,
      statusPekerjaan:
        typeof b.statusPekerjaan === 'string' ? cleanString(b.statusPekerjaan, 140) : existing.statusPekerjaan,
      statusKeaktifan:
        b.statusKeaktifan === 'Alumni' || b.statusKeaktifan === 'Aktif'
          ? b.statusKeaktifan
          : existing.statusKeaktifan,
      updatedAt: new Date().toISOString(),
    };
    db.members[idx] = updated;
    saveDatabase();
    res.json({ member: updated });
  });

  app.delete('/api/admin/members/:id', requireAdmin, (req, res) => {
    const before = db.members.length;
    db.members = db.members.filter((m) => m.id !== req.params.id);
    if (db.members.length === before) {
      res.status(404).json({ error: 'Data tidak ditemukan.' });
      return;
    }
    saveDatabase();
    res.json({ deleted: true });
  });

  // Bulk Excel Import
  app.post('/api/admin/members/import', requireAdmin, (req, res) => {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : null;
    if (!rows || rows.length === 0) {
      res.status(400).json({ error: 'Tidak ada baris data yang dikirim.' });
      return;
    }
    if (rows.length > 1000) {
      res.status(400).json({ error: 'Maksimal 1000 baris per impor Excel.' });
      return;
    }

    let inserted = 0;
    let updated = 0;
    const now = new Date().toISOString();

    for (const raw of rows) {
      if (!raw || typeof raw !== 'object') continue;
      const r = raw as Record<string, unknown>;
      const nama = cleanString(r.nama, 120);
      const nio = cleanString(r.nio, 50);
      if (!nama || !nio) continue;

      const existingIdx = db.members.findIndex((m) => m.nio.toLowerCase() === nio.toLowerCase());
      const statusKeaktifan: 'Aktif' | 'Alumni' =
        String(r.statusKeaktifan || '').toLowerCase() === 'aktif' ? 'Aktif' : 'Alumni';
      const jkRaw = String(r.jenisKelamin || '').toLowerCase();
      const jenisKelamin: 'Laki-laki' | 'Perempuan' | '' = jkRaw.includes('perempuan') || jkRaw === 'p'
        ? 'Perempuan'
        : jkRaw.includes('laki') || jkRaw === 'l'
        ? 'Laki-laki'
        : '';

      if (existingIdx !== -1) {
        const prev = db.members[existingIdx];
        db.members[existingIdx] = {
          ...prev,
          nama,
          alamat: cleanString(r.alamat, 240) || prev.alamat,
          asalParoki: cleanString(r.asalParoki, 120) || prev.asalParoki,
          angkatan: cleanString(r.angkatan, 30) || prev.angkatan,
          divisi: cleanString(r.divisi, 60) || prev.divisi,
          jabatan: cleanString(r.jabatan, 80) || prev.jabatan,
          tanggalLahir: cleanString(r.tanggalLahir, 30) || prev.tanggalLahir,
          jenisKelamin: jenisKelamin || prev.jenisKelamin,
          agama: cleanString(r.agama, 50) || prev.agama,
          noHp: cleanString(r.noHp, 40) || prev.noHp,
          sosialMedia: cleanString(r.sosialMedia, 120) || prev.sosialMedia,
          statusPekerjaan: cleanString(r.statusPekerjaan, 140) || prev.statusPekerjaan,
          statusKeaktifan,
          updatedAt: now,
        };
        updated += 1;
      } else {
        db.members.unshift({
          id: `mem-${crypto.randomUUID().slice(0, 8)}`,
          nio,
          nama,
          alamat: cleanString(r.alamat, 240),
          asalParoki: cleanString(r.asalParoki, 120),
          angkatan: cleanString(r.angkatan, 30),
          divisi: cleanString(r.divisi, 60),
          jabatan: cleanString(r.jabatan, 80),
          fotoUrl: '',
          urutan: 50,
          tanggalLahir: cleanString(r.tanggalLahir, 30),
          jenisKelamin,
          agama: cleanString(r.agama, 50) || 'Katolik',
          noHp: cleanString(r.noHp, 40),
          sosialMedia: cleanString(r.sosialMedia, 120),
          statusPekerjaan: cleanString(r.statusPekerjaan, 140),
          statusKeaktifan,
          updatedAt: now,
        });
        inserted += 1;
      }
    }

    saveDatabase();
    res.json({ inserted, updated, total: db.members.length });
  });

  // Server-generated Excel (.xlsx) download
  app.get('/api/admin/export/excel', requireAdmin, async (_req, res) => {
    const wb = new ExcelJS.Workbook();
    const wsMembers = wb.addWorksheet('Alumni_dan_Pengurus');
    wsMembers.columns = [
      { header: 'NIO', key: 'nio', width: 16 },
      { header: 'Nama', key: 'nama', width: 28 },
      { header: 'Tanggal Lahir', key: 'tanggalLahir', width: 15 },
      { header: 'Jenis Kelamin', key: 'jenisKelamin', width: 15 },
      { header: 'Agama', key: 'agama', width: 12 },
      { header: 'No HP', key: 'noHp', width: 18 },
      { header: 'Alamat', key: 'alamat', width: 32 },
      { header: 'Asal Paroki', key: 'asalParoki', width: 28 },
      { header: 'Kode Angkatan', key: 'angkatan', width: 14 },
      { header: 'Sosial Media', key: 'sosialMedia', width: 20 },
      { header: 'Status Pekerjaan / Mahasiswa', key: 'statusPekerjaan', width: 28 },
      { header: 'Status Keaktifan', key: 'statusKeaktifan', width: 16 },
      { header: 'Divisi', key: 'divisi', width: 20 },
      { header: 'Jabatan', key: 'jabatan', width: 20 },
    ];
    for (const m of db.members) {
      wsMembers.addRow(m);
    }

    const wsReg = wb.addWorksheet('Pendaftaran_Tahunan');
    wsReg.columns = [
      { header: 'Tanggal', key: 'tanggal', width: 14 },
      { header: 'Nama', key: 'nama', width: 28 },
      { header: 'NIO', key: 'nio', width: 16 },
      { header: 'Tanggal Lahir', key: 'tanggalLahir', width: 15 },
      { header: 'Jenis Kelamin', key: 'jenisKelamin', width: 15 },
      { header: 'Agama', key: 'agama', width: 12 },
      { header: 'No HP', key: 'noHp', width: 18 },
      { header: 'Alamat', key: 'alamat', width: 32 },
      { header: 'Asal Paroki', key: 'asalParoki', width: 28 },
      { header: 'Angkatan', key: 'angkatan', width: 12 },
      { header: 'Sosial Media', key: 'sosialMedia', width: 20 },
      { header: 'Status Pekerjaan / Mahasiswa', key: 'statusPekerjaan', width: 28 },
      { header: 'Pilihan Divisi', key: 'pilihanDivisi', width: 26 },
      { header: 'Status Seleksi', key: 'statusSeleksi', width: 16 },
      { header: 'Motivasi', key: 'motivasi', width: 40 },
    ];
    for (const r of db.registrations) {
      wsReg.addRow({
        ...r,
        tanggal: r.createdAt.slice(0, 10),
      });
    }

    const arrayBuffer = await wb.xlsx.writeBuffer();
    const buffer = Buffer.from(arrayBuffer);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="data-organisasi-lengkap.xlsx"');
    res.send(buffer);
  });

  // Activities CRUD
  app.post('/api/admin/activities', requireAdmin, (req, res) => {
    const b = req.body || {};
    const judul = cleanString(b.judul, 160);
    if (!judul) {
      res.status(400).json({ error: 'Judul kegiatan wajib diisi.' });
      return;
    }
    const allowedCats = ['Tahunan', 'Kerohanian', 'Sosial', 'Minat & Bakat', 'Eksternal'];
    const kategori = allowedCats.includes(b.kategori) ? b.kategori : 'Tahunan';
    const act: StoredActivity = {
      id: `act-${crypto.randomUUID().slice(0, 8)}`,
      judul,
      kategori,
      tanggal: cleanString(b.tanggal, 30) || new Date().toISOString().slice(0, 10),
      lokasi: cleanString(b.lokasi, 160),
      divisiPenanggungJawab: cleanString(b.divisiPenanggungJawab, 120),
      ringkasan: cleanString(b.ringkasan, 320),
      deskripsi: cleanString(b.deskripsi, 3000),
      fotoUrl: sanitizeImageUrl(b.fotoUrl),
      isTahunan: Boolean(b.isTahunan),
      peserta: cleanString(b.peserta, 80),
    };
    db.activities.unshift(act);
    saveDatabase();
    res.status(201).json({ activity: act });
  });

  app.put('/api/admin/activities/:id', requireAdmin, (req, res) => {
    const idx = db.activities.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
      return;
    }
    const b = req.body || {};
    const prev = db.activities[idx];
    const allowedCats = ['Tahunan', 'Kerohanian', 'Sosial', 'Minat & Bakat', 'Eksternal'];
    const updated: StoredActivity = {
      ...prev,
      judul: cleanString(b.judul, 160) || prev.judul,
      kategori: allowedCats.includes(b.kategori) ? b.kategori : prev.kategori,
      tanggal: typeof b.tanggal === 'string' ? cleanString(b.tanggal, 30) : prev.tanggal,
      lokasi: typeof b.lokasi === 'string' ? cleanString(b.lokasi, 160) : prev.lokasi,
      divisiPenanggungJawab:
        typeof b.divisiPenanggungJawab === 'string'
          ? cleanString(b.divisiPenanggungJawab, 120)
          : prev.divisiPenanggungJawab,
      ringkasan: typeof b.ringkasan === 'string' ? cleanString(b.ringkasan, 320) : prev.ringkasan,
      deskripsi: typeof b.deskripsi === 'string' ? cleanString(b.deskripsi, 3000) : prev.deskripsi,
      fotoUrl: typeof b.fotoUrl === 'string' ? sanitizeImageUrl(b.fotoUrl) : prev.fotoUrl,
      isTahunan: typeof b.isTahunan === 'boolean' ? b.isTahunan : prev.isTahunan,
      peserta: typeof b.peserta === 'string' ? cleanString(b.peserta, 80) : prev.peserta,
    };
    db.activities[idx] = updated;
    saveDatabase();
    res.json({ activity: updated });
  });

  app.delete('/api/admin/activities/:id', requireAdmin, (req, res) => {
    const before = db.activities.length;
    db.activities = db.activities.filter((a) => a.id !== req.params.id);
    if (db.activities.length === before) {
      res.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
      return;
    }
    saveDatabase();
    res.json({ deleted: true });
  });

  // Registration management
  app.patch('/api/admin/registrations/:id', requireAdmin, (req, res) => {
    const idx = db.registrations.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pendaftar tidak ditemukan.' });
      return;
    }
    const status = req.body?.statusSeleksi;
    if (status === 'Menunggu' || status === 'Diterima' || status === 'Cadangan') {
      db.registrations[idx].statusSeleksi = status;
      saveDatabase();
    }
    res.json({ registration: db.registrations[idx] });
  });

  app.post('/api/admin/registrations/:id/promote', requireAdmin, (req, res) => {
    const reg = db.registrations.find((r) => r.id === req.params.id);
    if (!reg) {
      res.status(404).json({ error: 'Pendaftar tidak ditemukan.' });
      return;
    }
    reg.statusSeleksi = 'Diterima';
    const newMember: StoredMember = {
      id: `mem-${crypto.randomUUID().slice(0, 8)}`,
      nio: reg.nio && reg.nio !== 'Calon Baru' ? reg.nio : `${reg.angkatan || '2026'}.01.${String(db.members.length + 1).padStart(3, '0')}`,
      nama: reg.nama,
      alamat: reg.alamat,
      asalParoki: reg.asalParoki,
      angkatan: reg.angkatan,
      divisi: cleanString(req.body?.divisi, 60) || reg.pilihanDivisi,
      jabatan: cleanString(req.body?.jabatan, 80) || 'Anggota 1',
      fotoUrl: '',
      urutan: 20,
      tanggalLahir: reg.tanggalLahir,
      jenisKelamin: reg.jenisKelamin,
      agama: reg.agama,
      noHp: reg.noHp,
      sosialMedia: reg.sosialMedia,
      statusPekerjaan: reg.statusPekerjaan,
      statusKeaktifan: 'Aktif',
      updatedAt: new Date().toISOString(),
    };
    db.members.unshift(newMember);
    saveDatabase();
    res.json({ member: newMember, registration: reg });
  });

  app.delete('/api/admin/registrations/:id', requireAdmin, (req, res) => {
    const before = db.registrations.length;
    db.registrations = db.registrations.filter((r) => r.id !== req.params.id);
    if (db.registrations.length === before) {
      res.status(404).json({ error: 'Pendaftar tidak ditemukan.' });
      return;
    }
    saveDatabase();
    res.json({ deleted: true });
  });

  // Vite middleware in dev, static dist in prod
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
