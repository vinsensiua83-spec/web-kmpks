export type DivisiKey =
  | 'Moderator'
  | 'Konsultasi'
  | 'Badan Pengurus Keuangan'
  | 'PI'
  | 'Kerohanian'
  | 'PDD'
  | 'USDA'
  | 'Minbat'
  | 'HIE'
  | '';

export const DIVISI_LIST: {
  key: Exclude<DivisiKey, ''>;
  label: string;
  subtitle: string;
  description: string;
}[] = [
  {
    key: 'Moderator',
    label: 'Moderator',
    subtitle: 'Pendamping Rohani & Pembina',
    description:
      'Memberikan arahan pastoral, pembinaan iman, dan pendampingan moral bagi seluruh gerak organisasi.',
  },
  {
    key: 'Konsultasi',
    label: 'Konsultasi',
    subtitle: 'Dewan Pertimbangan & Alumni Senior',
    description:
      'Memberikan masukan strategis, evaluasi kebijakan, serta menjaga kesinambungan visi antar periode.',
  },
  {
    key: 'Badan Pengurus Keuangan',
    label: 'Badan Pengurus Keuangan',
    subtitle: 'Pengawasan & Audit Keuangan',
    description:
      'Melakukan pendampingan tata kelola anggaran, verifikasi laporan kas, dan transparansi keuangan.',
  },
  {
    key: 'PI',
    label: 'Pengurus Inti (PI)',
    subtitle: 'Ketua, Wakil Ketua 1 & 2, Sekretaris 1 & 2, Bendahara 1 & 2',
    description:
      'Motor koordinasi eksekutif organisasi dalam memimpin kebijakan, kesekretariatan, dan kebendaharaan.',
  },
  {
    key: 'Kerohanian',
    label: 'Divisi Kerohanian',
    subtitle: 'Koordinator, Anggota 1 & 2',
    description:
      'Mengelola kegiatan misa, ibadat, rekoleksi, retret, dan pendalaman iman anggota.',
  },
  {
    key: 'PDD',
    label: 'Divisi PDD',
    subtitle: 'Publikasi dan Dokumentasi · Koordinator, Anggota 1 & 2',
    description:
      'Mengelola media informasi, desain publikasi, arsip fotografi, dan dokumentasi setiap program kerja.',
  },
  {
    key: 'USDA',
    label: 'Divisi USDA',
    subtitle: 'Usaha Dana · Koordinator, Anggota 1 & 2',
    description:
      'Menginisiasi kegiatan kewirausahaan kreatif dan penggalangan dana mandiri untuk operasional kegiatan.',
  },
  {
    key: 'Minbat',
    label: 'Divisi Minbat',
    subtitle: 'Minat dan Bakat · Koordinator, Anggota 1 & 2',
    description:
      'Mewadahi pengembangan potensi seni, musik, olahraga, dan kreativitas anggota melalui pentas dan latihan rutin.',
  },
  {
    key: 'HIE',
    label: 'Divisi HIE',
    subtitle: 'Hubungan Internal dan Eksternal · Koordinator, Anggota 1 & 2',
    description:
      'Menjalin relasi harmonis antaranggota, jejaring alumni, paroki, serta organisasi eksternal lintas kampus.',
  },
];

export interface OrgProfile {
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

export interface PublicAlumniItem {
  id: string;
  nio: string;
  nama: string;
  alamat: string;
  asalParoki: string;
  angkatan: string;
}

export interface PublicPengurusItem {
  id: string;
  nio: string;
  nama: string;
  alamat: string;
  asalParoki: string;
  angkatan: string;
  divisi: DivisiKey;
  jabatan: string;
  fotoUrl: string;
  urutan: number;
}

export interface MemberRecord extends PublicPengurusItem {
  tanggalLahir: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan' | '';
  agama: string;
  noHp: string;
  sosialMedia: string;
  statusPekerjaan: string;
  statusKeaktifan: 'Aktif' | 'Alumni';
  updatedAt: string;
}

export type ActivityCategory =
  | 'Tahunan'
  | 'Kerohanian'
  | 'Sosial'
  | 'Minat & Bakat'
  | 'Eksternal';

export interface ActivityItem {
  id: string;
  judul: string;
  kategori: ActivityCategory;
  tanggal: string;
  lokasi: string;
  divisiPenanggungJawab: string;
  ringkasan: string;
  deskripsi: string;
  fotoUrl: string;
  isTahunan: boolean;
  peserta: string;
}

export interface RegistrationSubmission {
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

export interface PublicBootstrapPayload {
  orgProfile: OrgProfile;
  pengurus: PublicPengurusItem[];
  alumni: PublicAlumniItem[];
  activities: ActivityItem[];
}

export interface AdminDashboardPayload {
  orgProfile: OrgProfile;
  members: MemberRecord[];
  activities: ActivityItem[];
  registrations: RegistrationSubmission[];
}

export interface AuthStatusPayload {
  configured: boolean;
  authenticated: boolean;
  envConfigured: boolean;
}
