import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import ExcelJS from 'exceljs';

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
  const now = new Date().toISOString();
  return {
    adminCredential: null,
    orgProfile: {
      name: 'KMK St. Albertus',
      fullName: 'Keluarga Mahasiswa Katolik St. Albertus',
      tagline: 'Bertumbuh dalam Iman, Persaudaraan, dan Pengabdian Nyata',
      background:
        'Berdiri sejak tahun 2012, Keluarga Mahasiswa Katolik (KMK) St. Albertus merupakan wadah pembinaan iman, pengembangan kepemimpinan, dan solidaritas sosial bagi mahasiswa serta kaum muda lintas paroki. Berakar pada semangat pelayanan dan persaudaraan, organisasi ini menjembatani generasi pengurus aktif bersama jaringan alumni untuk terus menghadirkan karya nyata di kampus, gereja, dan masyarakat.',
      vision:
        'Menjadi komunitas mahasiswa dan pemuda Katolik yang berkarakter tangguh, berakar kuat pada iman, serta berdampak nyata bagi sesama dan gereja.',
      missions: [
        'Menyelenggarakan pembinaan kerohanian yang relevan dan mendalam bagi anggota aktif.',
        'Mengembangkan kepemimpinan kader melalui tata kelola divisi yang kolaboratif dan transparan.',
        'Mempererat jejaring alumni lintas angkatan dan kolaborasi lintas paroki.',
        'Menggerakkan aksi sosial kemasyarakatan yang berkelanjutan.',
      ],
      kabinetName: 'Pengurus Periode 2025/2026 — Kabinet Cahaya Pelayanan',
      kabinetPhotoUrl: '/src/assets/images/pengurus_kabinet_group_1796380848012.jpg',
      heroPhotoUrl: '/src/assets/images/hero_community_gathering_1796380846733.jpg',
      address: 'Jl. Kesehatan No. 14, Sekip, Sleman, DI Yogyakarta 55281',
      email: 'sekretariat@kmkalbertus.or.id',
      instagram: '@kmk.stalbertus',
      registrationOpen: true,
      registrationTitle: 'Open Recruitment Kepengurusan Tahunan 2026/2027',
      registrationPeriod: '1 Desember – 20 Desember 2026',
      registrationInfo:
        'Terbuka bagi seluruh anggota muda dan mahasiswa Katolik yang siap bertumbuh serta melayani di divisi PI, Kerohanian, PDD, USDA, Minbat, maupun HIE.',
    },
    members: [
      // Moderator
      {
        id: 'pg-mod-1',
        nio: 'MOD.2015.001',
        nama: 'Rm. Antonius Adi Nugroho, Pr',
        alamat: 'Pastoran Paroki St. Yusup Bintaran, Yogyakarta',
        asalParoki: 'Paroki St. Yusup Bintaran',
        angkatan: 'Pembina',
        divisi: 'Moderator',
        jabatan: 'Moderator',
        fotoUrl: '',
        urutan: 1,
        tanggalLahir: '1980-06-13',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0812-2700-1101',
        sosialMedia: '@romo.antoniusadi',
        statusPekerjaan: 'Romo Moderator Mahasiswa',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      // Konsultasi
      {
        id: 'pg-kon-1',
        nio: '2018.01.004',
        nama: 'Clara Wijaya, S.T.',
        alamat: 'Jl. Kaliurang Km 6, Sleman',
        asalParoki: 'Paroki St. Yohanes Rasul Pringwulung',
        angkatan: '2018',
        divisi: 'Konsultasi',
        jabatan: 'Dewan Konsultasi 1',
        fotoUrl: '',
        urutan: 1,
        tanggalLahir: '2000-03-19',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0813-2841-9001',
        sosialMedia: '@clarawijaya_',
        statusPekerjaan: 'Project Manager — PT Karya Digital',
        statusKeaktifan: 'Alumni',
        updatedAt: now,
      },
      {
        id: 'pg-kon-2',
        nio: '2019.01.012',
        nama: 'Ignatius Bagas Kusuma, S.E.',
        alamat: 'Jl. Gejayan Gang Guru, Depok, Sleman',
        asalParoki: 'Paroki St. Antonius Kotabaru',
        angkatan: '2019',
        divisi: 'Konsultasi',
        jabatan: 'Dewan Konsultasi 2',
        fotoUrl: '',
        urutan: 2,
        tanggalLahir: '2001-08-22',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0856-4302-1190',
        sosialMedia: '@bagaskusuma.id',
        statusPekerjaan: 'Financial Analyst',
        statusKeaktifan: 'Alumni',
        updatedAt: now,
      },
      // Badan Pengurus Keuangan
      {
        id: 'pg-bpk-1',
        nio: '2021.02.008',
        nama: 'Yohanes Baptista Mahendra',
        alamat: 'Pogung Baru Blok D4, Sleman',
        asalParoki: 'Paroki St. Paulus Pringgolayan',
        angkatan: '2021',
        divisi: 'Badan Pengurus Keuangan',
        jabatan: 'Ketua BPK',
        fotoUrl: '',
        urutan: 1,
        tanggalLahir: '2003-01-14',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0812-9910-4421',
        sosialMedia: '@yohanes.mahendra',
        statusPekerjaan: 'Mahasiswa Akuntansi Semester 7',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-bpk-2',
        nio: '2022.02.019',
        nama: 'Elisabeth Tania Putri',
        alamat: 'Jl. Cenderawasih No. 8, Demangan',
        asalParoki: 'Paroki Kristus Raja Baciro',
        angkatan: '2022',
        divisi: 'Badan Pengurus Keuangan',
        jabatan: 'Anggota BPK',
        fotoUrl: '',
        urutan: 2,
        tanggalLahir: '2004-04-05',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0878-3902-1182',
        sosialMedia: '@elisabethtania',
        statusPekerjaan: 'Mahasiswa Manajemen Keuangan',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      // Pengurus Inti (PI)
      {
        id: 'pg-pi-1',
        nio: '2023.01.001',
        nama: 'Andreas Pratama Putra',
        alamat: 'Jl. Colombo No. 22, Depok, Sleman',
        asalParoki: 'Paroki St. Antonius Kotabaru',
        angkatan: '2023',
        divisi: 'PI',
        jabatan: 'Ketua',
        fotoUrl: '',
        urutan: 1,
        tanggalLahir: '2005-02-11',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0812-3401-2201',
        sosialMedia: '@andreaspratama',
        statusPekerjaan: 'Mahasiswa Teknik Sipil',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-pi-2',
        nio: '2023.01.002',
        nama: 'Brigita Ayu Lestari',
        alamat: 'Condongcatur, Depok, Sleman',
        asalParoki: 'Paroki St. Yohanes Rasul Pringwulung',
        angkatan: '2023',
        divisi: 'PI',
        jabatan: 'Wakil Ketua 1',
        fotoUrl: '',
        urutan: 2,
        tanggalLahir: '2005-05-18',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0813-2901-8840',
        sosialMedia: '@brigita.ayu',
        statusPekerjaan: 'Mahasiswa Ilmu Komunikasi',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-pi-3',
        nio: '2023.01.003',
        nama: 'Rafael Hendra Wijaya',
        alamat: 'Jl. Babarsari No. 45, Sleman',
        asalParoki: 'Paroki St. Maria Assumpta Babarsari',
        angkatan: '2023',
        divisi: 'PI',
        jabatan: 'Wakil Ketua 2',
        fotoUrl: '',
        urutan: 3,
        tanggalLahir: '2004-11-29',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0852-9104-3321',
        sosialMedia: '@rafaelhendra',
        statusPekerjaan: 'Mahasiswa Informatika',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-pi-4',
        nio: '2023.01.004',
        nama: 'Theresia Amanda Sari',
        alamat: 'Jl. Monjali No. 91, Sinduadi',
        asalParoki: 'Paroki St. Albertus Magnus Jetis',
        angkatan: '2023',
        divisi: 'PI',
        jabatan: 'Sekretaris 1',
        fotoUrl: '',
        urutan: 4,
        tanggalLahir: '2005-07-07',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0819-0421-5532',
        sosialMedia: '@theresia.amanda',
        statusPekerjaan: 'Mahasiswa Administrasi Publik',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-pi-5',
        nio: '2024.01.007',
        nama: 'Gabriel Kevin Santoso',
        alamat: 'Seturan, Caturtunggal, Sleman',
        asalParoki: 'Paroki St. Maria Assumpta Babarsari',
        angkatan: '2024',
        divisi: 'PI',
        jabatan: 'Sekretaris 2',
        fotoUrl: '',
        urutan: 5,
        tanggalLahir: '2006-01-24',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0812-8840-7712',
        sosialMedia: '@gkevinsantoso',
        statusPekerjaan: 'Mahasiswa Sistem Informasi',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-pi-6',
        nio: '2023.01.005',
        nama: 'Monika Sekar Larasati',
        alamat: 'Jl. Solo Km 7, Maguwoharjo',
        asalParoki: 'Paroki St. Petrus & Paulus Kelor',
        angkatan: '2023',
        divisi: 'PI',
        jabatan: 'Bendahara 1',
        fotoUrl: '',
        urutan: 6,
        tanggalLahir: '2005-09-12',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0821-3390-1420',
        sosialMedia: '@monikasekar',
        statusPekerjaan: 'Mahasiswa Ekonomi Pembangunan',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-pi-7',
        nio: '2024.01.009',
        nama: 'Stefanus Dimas Prasetyo',
        alamat: 'Jl. Palagan Tentara Pelajar Km 8',
        asalParoki: 'Paroki St. Aloysius Gonzaga Mlati',
        angkatan: '2024',
        divisi: 'PI',
        jabatan: 'Bendahara 2',
        fotoUrl: '',
        urutan: 7,
        tanggalLahir: '2006-03-04',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0857-2910-8834',
        sosialMedia: '@stefanusdimas',
        statusPekerjaan: 'Mahasiswa Akuntansi',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      // Kerohanian
      {
        id: 'pg-roh-1',
        nio: '2023.02.010',
        nama: 'Bernadus Yosef Kristanto',
        alamat: 'Jl. Godean Km 4, Banyuraden',
        asalParoki: 'Paroki St. Yoseph Medari',
        angkatan: '2023',
        divisi: 'Kerohanian',
        jabatan: 'Koordinator',
        fotoUrl: '',
        urutan: 1,
        tanggalLahir: '2005-04-20',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0813-9201-4410',
        sosialMedia: '@yosefkristanto',
        statusPekerjaan: 'Mahasiswa Filsafat Keilahian',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-roh-2',
        nio: '2024.02.011',
        nama: 'Agnes Maria Margareta',
        alamat: 'Jl. Wates Km 3, Kasihan',
        asalParoki: 'Paroki Hati Kudus Tuhan Yesus Ganjuran',
        angkatan: '2024',
        divisi: 'Kerohanian',
        jabatan: 'Anggota 1',
        fotoUrl: '',
        urutan: 2,
        tanggalLahir: '2006-06-15',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0858-6602-9102',
        sosialMedia: '@agnesmargareta',
        statusPekerjaan: 'Mahasiswa Psikologi',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-roh-3',
        nio: '2024.02.012',
        nama: 'Lukas Adi Saputra',
        alamat: 'Jl. Bantul Km 5, Sewon',
        asalParoki: 'Paroki St. Yakobus Klodran',
        angkatan: '2024',
        divisi: 'Kerohanian',
        jabatan: 'Anggota 2',
        fotoUrl: '',
        urutan: 3,
        tanggalLahir: '2006-10-08',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0812-2650-3391',
        sosialMedia: '@lukasadi_s',
        statusPekerjaan: 'Mahasiswa Pendidikan Bahasa',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      // PDD
      {
        id: 'pg-pdd-1',
        nio: '2023.03.014',
        nama: 'Katarina Nadine Febrianti',
        alamat: 'Demangan Baru, Depok, Sleman',
        asalParoki: 'Paroki Kristus Raja Baciro',
        angkatan: '2023',
        divisi: 'PDD',
        jabatan: 'Koordinator',
        fotoUrl: '',
        urutan: 1,
        tanggalLahir: '2005-02-27',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0812-3890-2214',
        sosialMedia: '@nadinefebri',
        statusPekerjaan: 'Mahasiswa Desain Komunikasi Visual',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-pdd-2',
        nio: '2024.03.015',
        nama: 'Mikhael Darren Gunawan',
        alamat: 'Jl. Magelang Km 5, Sinduadi',
        asalParoki: 'Paroki St. Albertus Magnus Jetis',
        angkatan: '2024',
        divisi: 'PDD',
        jabatan: 'Anggota 1',
        fotoUrl: '',
        urutan: 2,
        tanggalLahir: '2006-05-03',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0877-3829-1044',
        sosialMedia: '@darrengunawan',
        statusPekerjaan: 'Mahasiswa Ilmu Komputer',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-pdd-3',
        nio: '2024.03.016',
        nama: 'Veronika Citra Dewanti',
        alamat: 'Perum Minomartani, Ngaglik',
        asalParoki: 'Paroki St. Petrus & Paulus Minomartani',
        angkatan: '2024',
        divisi: 'PDD',
        jabatan: 'Anggota 2',
        fotoUrl: '',
        urutan: 3,
        tanggalLahir: '2006-08-19',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0851-5540-9821',
        sosialMedia: '@citra.dewanti',
        statusPekerjaan: 'Mahasiswa Arsitektur',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      // USDA
      {
        id: 'pg-usda-1',
        nio: '2023.04.018',
        nama: 'Paulus Reno Firmansyah',
        alamat: 'Jl. Laksda Adisucipto Km 6',
        asalParoki: 'Paroki St. Maria Assumpta Babarsari',
        angkatan: '2023',
        divisi: 'USDA',
        jabatan: 'Koordinator',
        fotoUrl: '',
        urutan: 1,
        tanggalLahir: '2005-01-30',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0812-4490-1208',
        sosialMedia: '@renofirmansyah',
        statusPekerjaan: 'Mahasiswa Manajemen Bisnis',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-usda-2',
        nio: '2024.04.019',
        nama: 'Cecilia Vania Kusumawati',
        alamat: 'Jl. Affandi, Santren, Depok',
        asalParoki: 'Paroki St. Yohanes Rasul Pringwulung',
        angkatan: '2024',
        divisi: 'USDA',
        jabatan: 'Anggota 1',
        fotoUrl: '',
        urutan: 2,
        tanggalLahir: '2006-07-21',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0822-2189-4003',
        sosialMedia: '@vaniakusuma',
        statusPekerjaan: 'Mahasiswa Kewirausahaan',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-usda-3',
        nio: '2024.04.020',
        nama: 'Damianus Felix Hartono',
        alamat: 'Jl. Parangtritis Km 4,5',
        asalParoki: 'Paroki St. Paulus Pringgolayan',
        angkatan: '2024',
        divisi: 'USDA',
        jabatan: 'Anggota 2',
        fotoUrl: '',
        urutan: 3,
        tanggalLahir: '2006-04-11',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0813-9022-5518',
        sosialMedia: '@felixhartono',
        statusPekerjaan: 'Mahasiswa Agribisnis',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      // Minbat
      {
        id: 'pg-min-1',
        nio: '2023.05.022',
        nama: 'Dominikus Arya Wibowo',
        alamat: 'Kotabaru, Gondokusuman, Yogyakarta',
        asalParoki: 'Paroki St. Antonius Kotabaru',
        angkatan: '2023',
        divisi: 'Minbat',
        jabatan: 'Koordinator',
        fotoUrl: '',
        urutan: 1,
        tanggalLahir: '2005-08-08',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0811-2671-8890',
        sosialMedia: '@aryawibowo_',
        statusPekerjaan: 'Mahasiswa Seni Musik',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-min-2',
        nio: '2024.05.023',
        nama: 'Maria Goretti Intan Permata',
        alamat: 'Jl. Taman Siswa No. 31, Mergangsan',
        asalParoki: 'Paroki St. Yusup Bintaran',
        angkatan: '2024',
        divisi: 'Minbat',
        jabatan: 'Anggota 1',
        fotoUrl: '',
        urutan: 2,
        tanggalLahir: '2006-09-25',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0856-4881-2094',
        sosialMedia: '@intanpermata.m',
        statusPekerjaan: 'Mahasiswa Sastra Inggris',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-min-3',
        nio: '2024.05.024',
        nama: 'Timotius Bima Pratama',
        alamat: 'Jl. Kusumanegara No. 88',
        asalParoki: 'Paroki Kristus Raja Baciro',
        angkatan: '2024',
        divisi: 'Minbat',
        jabatan: 'Anggota 2',
        fotoUrl: '',
        urutan: 3,
        tanggalLahir: '2006-12-02',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0819-3302-4491',
        sosialMedia: '@bimapratama',
        statusPekerjaan: 'Mahasiswa Ilmu Keolahragaan',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      // HIE
      {
        id: 'pg-hie-1',
        nio: '2023.06.026',
        nama: 'Fransiska Bella Oktaviani',
        alamat: 'Jl. Kaliurang Km 5,5, Caturtunggal',
        asalParoki: 'Paroki St. Yohanes Rasul Pringwulung',
        angkatan: '2023',
        divisi: 'HIE',
        jabatan: 'Koordinator',
        fotoUrl: '',
        urutan: 1,
        tanggalLahir: '2005-10-17',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0812-7741-9023',
        sosialMedia: '@bellaoktaviani',
        statusPekerjaan: 'Mahasiswa Hubungan Internasional',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-hie-2',
        nio: '2024.06.027',
        nama: 'Nikolaus Evan Kurniawan',
        alamat: 'Nologaten, Caturtunggal, Sleman',
        asalParoki: 'Paroki St. Maria Assumpta Babarsari',
        angkatan: '2024',
        divisi: 'HIE',
        jabatan: 'Anggota 1',
        fotoUrl: '',
        urutan: 2,
        tanggalLahir: '2006-02-14',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0852-1904-8820',
        sosialMedia: '@evankurniawan',
        statusPekerjaan: 'Mahasiswa Hukum',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      {
        id: 'pg-hie-3',
        nio: '2024.06.028',
        nama: 'Yuliana Rosa Adelia',
        alamat: 'Jl. Brigjen Katamso No. 19',
        asalParoki: 'Paroki St. Fransiskus Xaverius Kidul Loji',
        angkatan: '2024',
        divisi: 'HIE',
        jabatan: 'Anggota 2',
        fotoUrl: '',
        urutan: 3,
        tanggalLahir: '2006-07-09',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0813-2201-7745',
        sosialMedia: '@rosaadelia_',
        statusPekerjaan: 'Mahasiswa Sosiologi',
        statusKeaktifan: 'Aktif',
        updatedAt: now,
      },
      // Alumni Directory Seed
      {
        id: 'al-2019-1',
        nio: '2019.01.003',
        nama: 'Mateus Hendrawan',
        alamat: 'Jl. Sudirman No. 54, Jakarta Selatan',
        asalParoki: 'Paroki St. Yohanes Penginjil Blok B',
        angkatan: '2019',
        divisi: '',
        jabatan: '',
        fotoUrl: '',
        urutan: 99,
        tanggalLahir: '2001-04-12',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0812-8801-2301',
        sosialMedia: '@mateus.hendrawan',
        statusPekerjaan: 'Software Engineer — Bank Mandiri',
        statusKeaktifan: 'Alumni',
        updatedAt: now,
      },
      {
        id: 'al-2020-1',
        nio: '2020.02.011',
        nama: 'Klara Anastasia Dewi',
        alamat: 'Jl. Diponegoro No. 12, Semarang',
        asalParoki: 'Paroki Katedral Santa Perawan Maria Ratu Rosario Suci',
        angkatan: '2020',
        divisi: '',
        jabatan: '',
        fotoUrl: '',
        urutan: 99,
        tanggalLahir: '2002-09-05',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0813-4420-9180',
        sosialMedia: '@klara.anastasia',
        statusPekerjaan: 'Dokter Muda RSUP Kariadi',
        statusKeaktifan: 'Alumni',
        updatedAt: now,
      },
      {
        id: 'al-2020-2',
        nio: '2020.03.017',
        nama: 'Petrus Damar Santoso',
        alamat: 'Jl. Slamet Riyadi No. 108, Surakarta',
        asalParoki: 'Paroki St. Antonius Purbayan',
        angkatan: '2020',
        divisi: '',
        jabatan: '',
        fotoUrl: '',
        urutan: 99,
        tanggalLahir: '2002-01-28',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0856-2291-4401',
        sosialMedia: '@damarsantoso',
        statusPekerjaan: 'Arsitek — Studio Ruang Timur',
        statusKeaktifan: 'Alumni',
        updatedAt: now,
      },
      {
        id: 'al-2021-1',
        nio: '2021.01.006',
        nama: 'Helena Puspita Sari',
        alamat: 'Jl. Merdeka No. 18, Bandung',
        asalParoki: 'Paroki Katedral St. Petrus Bandung',
        angkatan: '2021',
        divisi: '',
        jabatan: '',
        fotoUrl: '',
        urutan: 99,
        tanggalLahir: '2003-07-16',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0812-3310-8942',
        sosialMedia: '@helenapuspita',
        statusPekerjaan: 'Auditor Junior — KAP Ernst & Young',
        statusKeaktifan: 'Alumni',
        updatedAt: now,
      },
      {
        id: 'al-2022-1',
        nio: '2022.04.015',
        nama: 'Benediktus Galih Prasetyo',
        alamat: 'Jl. Pemuda No. 72, Magelang',
        asalParoki: 'Paroki St. Ignatius Magelang',
        angkatan: '2022',
        divisi: '',
        jabatan: '',
        fotoUrl: '',
        urutan: 99,
        tanggalLahir: '2004-03-22',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        noHp: '0821-4490-7712',
        sosialMedia: '@galihprasetyo',
        statusPekerjaan: 'Product Designer — StartUp Edukasi',
        statusKeaktifan: 'Alumni',
        updatedAt: now,
      },
      {
        id: 'al-2022-2',
        nio: '2022.05.021',
        nama: 'Patricia Melani Wijaya',
        alamat: 'Jl. Raya Darmo No. 35, Surabaya',
        asalParoki: 'Paroki Hati Kudus Yesus Katedral Surabaya',
        angkatan: '2022',
        divisi: '',
        jabatan: '',
        fotoUrl: '',
        urutan: 99,
        tanggalLahir: '2004-11-10',
        jenisKelamin: 'Perempuan',
        agama: 'Katolik',
        noHp: '0819-5501-3348',
        sosialMedia: '@patriciamelani',
        statusPekerjaan: 'Mahasiswa Profesi Apoteker',
        statusKeaktifan: 'Alumni',
        updatedAt: now,
      },
    ],
    activities: [
      {
        id: 'act-1',
        judul: 'Makrab & Pelantikan Pengurus Tahunan 2026',
        kategori: 'Tahunan',
        tanggal: '2026-10-17',
        lokasi: 'Wisma Sejahtera Kaliurang, Sleman',
        divisiPenanggungJawab: 'Pengurus Inti & Kerohanian',
        ringkasan:
          'Malam keakraban lintas angkatan dan misa perutusan pengurus baru periode pelayanan 2026/2027.',
        deskripsi:
          'Kegiatan tahunan ini mempertemukan anggota baru, pengurus aktif, dewan konsultasi, serta alumni dalam suasana kekeluargaan di kawasan Kaliurang. Rangkaian acara meliputi sesi dinamika kelompok, sharing pengalaman kepemimpinan, refleksi iman bersama Romo Moderator, serta misa pelantikan dan serah terima jabatan.',
        fotoUrl: '/src/assets/images/kegiatan_makrab_retreat_1796380848488.jpg',
        isTahunan: true,
        peserta: '135 Peserta',
      },
      {
        id: 'act-2',
        judul: 'Bakti Sosial & Pojok Baca Paroki',
        kategori: 'Sosial',
        tanggal: '2026-08-23',
        lokasi: 'Halaman Gereja & Panti Asuhan St. Yusup',
        divisiPenanggungJawab: 'Divisi HIE & USDA',
        ringkasan:
          'Penyaluran 450 buku bacaan anak, paket sembako, serta pemeriksaan kesehatan gratis bagi warga sekitar paroki.',
        deskripsi:
          'Sebagai wujud kepedulian sosial, Divisi HIE bersama USDA menggalang donasi buku bacaan dan kebutuhan pokok dari jaringan alumni dan mahasiswa. Kegiatan ditutup dengan pendampingan belajar kreatif bersama anak-anak lingkungan paroki.',
        fotoUrl: '/src/assets/images/kegiatan_baksos_paroki_1796380848247.jpg',
        isTahunan: true,
        peserta: '85 Relawan & 120 Penerima Manfaat',
      },
      {
        id: 'act-3',
        judul: 'Malam Akustik & Gelar Talenta Anggota',
        kategori: 'Minat & Bakat',
        tanggal: '2026-06-14',
        lokasi: 'Auditorium Graha Mahasiswa Yogyakarta',
        divisiPenanggungJawab: 'Divisi Minbat & PDD',
        ringkasan:
          'Panggung ekspresi seni musik, paduan suara, dan karya kreatif mahasiswa Katolik lintas jurusan.',
        deskripsi:
          'Acara tahunan Divisi Minat dan Bakat untuk menyalurkan potensi musikalitas, teater, dan seni rupa anggota. Seluruh dokumentasi foto dan siaran langsung dikelola penuh oleh tim kreatif PDD.',
        fotoUrl: '/src/assets/images/kegiatan_minbat_acoustic_1796380848841.jpg',
        isTahunan: true,
        peserta: '210 Penonton & 12 Penampil',
      },
      {
        id: 'act-4',
        judul: 'Rekoleksi Prapaskah & Misa Kampus',
        kategori: 'Kerohanian',
        tanggal: '2026-03-28',
        lokasi: 'Kapel St. Albertus & Aula Pastoral',
        divisiPenanggungJawab: 'Divisi Kerohanian',
        ringkasan:
          'Pendalaman spiritualitas pelayanan mahasiswa bersama Romo Moderator dan tim liturgi kampus.',
        deskripsi:
          'Kegiatan pembinaan iman rutin menjelang Paskah dengan tema "Berakar dalam Kasih, Berbuah dalam Aksi". Peserta diajak berefleksi mengenai keseimbangan studi, pelayanan organisasi, dan kepedulian sosial.',
        fotoUrl: '/src/assets/images/hero_community_gathering_1796380846733.jpg',
        isTahunan: false,
        peserta: '95 Peserta',
      },
    ],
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

function hashPassword(password: string, salt?: string): AdminCredential {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return {
    salt: usedSalt,
    hash: derived,
    createdAt: new Date().toISOString(),
  };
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
  if (trimmed.startsWith('/src/assets/')) return trimmed.slice(0, 500);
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
    const needsSetup = !envSet && !db.adminCredential;
    const authenticated = verifySessionToken(extractBearerToken(req));
    res.json({ needsSetup, authenticated, envConfigured: envSet });
  });

  // One-time admin bootstrap when ADMIN_PASSCODE env is not configured
  app.post('/api/auth/setup', (req, res) => {
    if (getEnvPasscode().length > 0 || db.adminCredential) {
      res.status(409).json({ error: 'Kata sandi admin sudah dikonfigurasi.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Kata sandi admin minimal 6 karakter.' });
      return;
    }
    db.adminCredential = hashPassword(password);
    saveDatabase();
    const token = createSessionToken();
    res.json({ token });
  });

  // Admin login
  app.post('/api/auth/login', (req, res) => {
    const envSet = getEnvPasscode().length > 0;
    if (!envSet && !db.adminCredential) {
      res.status(400).json({ error: 'Silakan buat kata sandi admin pertama kali terlebih dahulu.' });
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
