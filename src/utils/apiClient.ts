import {
  DIVISI_LIST,
  type ActivityItem,
  type AdminDashboardPayload,
  type AuthStatusPayload,
  type MemberRecord,
  type OrgProfile,
  type PublicBootstrapPayload,
  type RegistrationSubmission,
} from '../types';
import {
  createSeedActivities,
  createSeedMembers,
  createSeedOrgProfile,
} from '../data/seedData';
import type { ParsedExcelMemberRow } from './excel';

const STATIC_DB_KEY = 'kmk_portal_static_db_v1';

interface StaticStore {
  adminCredential: { salt: string; hash: string } | null;
  orgProfile: OrgProfile;
  members: MemberRecord[];
  activities: ActivityItem[];
  registrations: RegistrationSubmission[];
}

let detectedMode: 'unknown' | 'server' | 'static' = 'unknown';

async function isServerBackendAvailable(): Promise<boolean> {
  if (detectedMode === 'server') return true;
  if (detectedMode === 'static') return false;
  try {
    const res = await fetch('/api/auth/status');
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      detectedMode = 'server';
      return true;
    }
  } catch {
    // Fall through to static mode
  }
  detectedMode = 'static';
  return false;
}

function loadStaticStore(): StaticStore {
  try {
    const raw = window.localStorage.getItem(STATIC_DB_KEY);
    if (raw) {
      return JSON.parse(raw) as StaticStore;
    }
  } catch {
    // Ignore parse error and re-seed
  }
  const initial: StaticStore = {
    adminCredential: null,
    orgProfile: createSeedOrgProfile(),
    members: createSeedMembers(),
    activities: createSeedActivities(),
    registrations: [],
  };
  saveStaticStore(initial);
  return initial;
}

function saveStaticStore(store: StaticStore) {
  window.localStorage.setItem(STATIC_DB_KEY, JSON.stringify(store));
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomHex(len = 16): string {
  const arr = new Uint8Array(len);
  window.crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const apiClient = {
  async getAuthStatus(token: string | null): Promise<AuthStatusPayload> {
    if (await isServerBackendAvailable()) {
      const res = await fetch('/api/auth/status', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Gagal memeriksa status auth');
      return (await res.json()) as AuthStatusPayload;
    }
    const store = loadStaticStore();
    return {
      needsSetup: !store.adminCredential,
      authenticated: Boolean(token),
      envConfigured: false,
    };
  },

  async setupAdmin(password: string): Promise<{ token: string }> {
    if (await isServerBackendAvailable()) {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan kata sandi admin.');
      return data as { token: string };
    }
    const store = loadStaticStore();
    if (store.adminCredential) {
      throw new Error('Kata sandi admin sudah dikonfigurasi.');
    }
    const salt = randomHex(16);
    const hash = await sha256Hex(`${salt}:${password}`);
    store.adminCredential = { salt, hash };
    saveStaticStore(store);
    return { token: `static-${randomHex(24)}` };
  },

  async loginAdmin(password: string): Promise<{ token: string }> {
    if (await isServerBackendAvailable()) {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Kata sandi admin salah.');
      return data as { token: string };
    }
    const store = loadStaticStore();
    if (!store.adminCredential) {
      throw new Error('Silakan buat kata sandi admin terlebih dahulu.');
    }
    const attempt = await sha256Hex(`${store.adminCredential.salt}:${password}`);
    if (attempt !== store.adminCredential.hash) {
      throw new Error('Kata sandi admin salah.');
    }
    return { token: `static-${randomHex(24)}` };
  },

  async getPublicBootstrap(): Promise<PublicBootstrapPayload> {
    if (await isServerBackendAvailable()) {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) throw new Error('Gagal memuat data portal.');
      return (await res.json()) as PublicBootstrapPayload;
    }
    const store = loadStaticStore();
    return {
      orgProfile: store.orgProfile,
      pengurus: store.members
        .filter((m) => m.divisi && m.jabatan)
        .sort((a, b) => a.urutan - b.urutan)
        .map((m) => ({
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
        })),
      alumni: store.members
        .filter((m) => m.statusKeaktifan === 'Alumni')
        .map((m) => ({
          id: m.id,
          nio: m.nio,
          nama: m.nama,
          alamat: m.alamat,
          asalParoki: m.asalParoki,
          angkatan: m.angkatan,
        })),
      activities: store.activities,
    };
  },

  async submitRegistration(payload: Record<string, unknown>): Promise<void> {
    if (await isServerBackendAvailable()) {
      const res = await fetch('/api/public/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim pendaftaran.');
      return;
    }
    const store = loadStaticStore();
    if (!store.orgProfile.registrationOpen) {
      throw new Error('Pendaftaran kepengurusan tahunan sedang ditutup.');
    }
    const submission: RegistrationSubmission = {
      id: `reg-${randomHex(4)}`,
      nama: String(payload.nama || '').trim(),
      tanggalLahir: String(payload.tanggalLahir || '').trim(),
      jenisKelamin: payload.jenisKelamin === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
      agama: String(payload.agama || 'Katolik').trim(),
      nio: String(payload.nio || '').trim() || 'Calon Baru',
      noHp: String(payload.noHp || '').trim(),
      alamat: String(payload.alamat || '').trim(),
      asalParoki: String(payload.asalParoki || '').trim(),
      angkatan: String(payload.angkatan || '').trim(),
      sosialMedia: String(payload.sosialMedia || '').trim(),
      statusPekerjaan: String(payload.statusPekerjaan || 'Mahasiswa').trim(),
      pilihanDivisi: String(payload.pilihanDivisi || '').trim(),
      motivasi: String(payload.motivasi || '').trim(),
      statusSeleksi: 'Menunggu',
      createdAt: new Date().toISOString(),
    };
    store.registrations.unshift(submission);
    saveStaticStore(store);
  },

  async getAdminData(token: string): Promise<AdminDashboardPayload> {
    if (await isServerBackendAvailable()) {
      const res = await fetch('/api/admin/data', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) throw new Error('UNAUTHORIZED');
      if (!res.ok) throw new Error('Gagal memuat data admin.');
      return (await res.json()) as AdminDashboardPayload;
    }
    const store = loadStaticStore();
    return {
      orgProfile: store.orgProfile,
      members: store.members,
      activities: store.activities,
      registrations: store.registrations,
    };
  },

  async saveProfile(token: string, profile: OrgProfile): Promise<void> {
    if (await isServerBackendAvailable()) {
      const res = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profile),
      });
      if (!res.ok) throw new Error('Gagal menyimpan pengaturan.');
      return;
    }
    const store = loadStaticStore();
    store.orgProfile = profile;
    saveStaticStore(store);
  },

  async saveMember(
    token: string,
    id: string | null,
    form: Omit<MemberRecord, 'id' | 'updatedAt'>
  ): Promise<void> {
    if (await isServerBackendAvailable()) {
      const url = id ? `/api/admin/members/${id}` : '/api/admin/members';
      const res = await fetch(url, {
        method: id ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan data anggota.');
      return;
    }
    const store = loadStaticStore();
    const now = new Date().toISOString();
    if (id) {
      store.members = store.members.map((m) => (m.id === id ? { ...m, ...form, updatedAt: now } : m));
    } else {
      store.members.unshift({ ...form, id: `mem-${randomHex(4)}`, updatedAt: now });
    }
    saveStaticStore(store);
  },

  async deleteMember(token: string, id: string): Promise<void> {
    if (await isServerBackendAvailable()) {
      const res = await fetch(`/api/admin/members/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Gagal menghapus data.');
      return;
    }
    const store = loadStaticStore();
    store.members = store.members.filter((m) => m.id !== id);
    saveStaticStore(store);
  },

  async importMembers(
    token: string,
    rows: ParsedExcelMemberRow[]
  ): Promise<{ inserted: number; updated: number }> {
    if (await isServerBackendAvailable()) {
      const res = await fetch('/api/admin/members/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rows }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengimpor Excel.');
      return data as { inserted: number; updated: number };
    }
    const store = loadStaticStore();
    const now = new Date().toISOString();
    let inserted = 0;
    let updated = 0;
    for (const r of rows) {
      const idx = store.members.findIndex((m) => m.nio.toLowerCase() === r.nio.toLowerCase());
      if (idx !== -1) {
        store.members[idx] = {
          ...store.members[idx],
          ...r,
          divisi: (r.divisi as MemberRecord['divisi']) || store.members[idx].divisi,
          updatedAt: now,
        };
        updated += 1;
      } else {
        store.members.unshift({
          ...r,
          id: `mem-${randomHex(4)}`,
          divisi: (r.divisi as MemberRecord['divisi']) || '',
          fotoUrl: '',
          urutan: 50,
          updatedAt: now,
        });
        inserted += 1;
      }
    }
    saveStaticStore(store);
    return { inserted, updated };
  },

  async saveActivity(
    token: string,
    id: string | null,
    form: Omit<ActivityItem, 'id'>
  ): Promise<void> {
    if (await isServerBackendAvailable()) {
      const url = id ? `/api/admin/activities/${id}` : '/api/admin/activities';
      const res = await fetch(url, {
        method: id ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan kegiatan.');
      return;
    }
    const store = loadStaticStore();
    if (id) {
      store.activities = store.activities.map((a) => (a.id === id ? { ...form, id } : a));
    } else {
      store.activities.unshift({ ...form, id: `act-${randomHex(4)}` });
    }
    saveStaticStore(store);
  },

  async deleteActivity(token: string, id: string): Promise<void> {
    if (await isServerBackendAvailable()) {
      const res = await fetch(`/api/admin/activities/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Gagal menghapus kegiatan.');
      return;
    }
    const store = loadStaticStore();
    store.activities = store.activities.filter((a) => a.id !== id);
    saveStaticStore(store);
  },

  async updateRegistrationStatus(
    token: string,
    id: string,
    statusSeleksi: RegistrationSubmission['statusSeleksi']
  ): Promise<void> {
    if (await isServerBackendAvailable()) {
      const res = await fetch(`/api/admin/registrations/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ statusSeleksi }),
      });
      if (!res.ok) throw new Error('Gagal memperbarui status.');
      return;
    }
    const store = loadStaticStore();
    store.registrations = store.registrations.map((r) =>
      r.id === id ? { ...r, statusSeleksi } : r
    );
    saveStaticStore(store);
  },

  async promoteRegistration(
    token: string,
    reg: RegistrationSubmission,
    divisi: string
  ): Promise<void> {
    if (await isServerBackendAvailable()) {
      const res = await fetch(`/api/admin/registrations/${reg.id}/promote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ divisi, jabatan: 'Anggota 1' }),
      });
      if (!res.ok) throw new Error('Gagal memproses penerimaan.');
      return;
    }
    const store = loadStaticStore();
    store.registrations = store.registrations.map((r) =>
      r.id === reg.id ? { ...r, statusSeleksi: 'Diterima' } : r
    );
    const matchedDivisi =
      DIVISI_LIST.find((d) => divisi.toLowerCase().includes(d.key.toLowerCase()))?.key ||
      'Kerohanian';
    store.members.unshift({
      id: `mem-${randomHex(4)}`,
      nio:
        reg.nio && reg.nio !== 'Calon Baru'
          ? reg.nio
          : `${reg.angkatan || '2026'}.01.${String(store.members.length + 1).padStart(3, '0')}`,
      nama: reg.nama,
      alamat: reg.alamat,
      asalParoki: reg.asalParoki,
      angkatan: reg.angkatan,
      divisi: matchedDivisi,
      jabatan: 'Anggota 1',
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
    });
    saveStaticStore(store);
  },
};
