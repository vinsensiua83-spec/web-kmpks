import ExcelJS from 'exceljs';
import type { MemberRecord } from '../types';

export interface ParsedExcelMemberRow {
  nio: string;
  nama: string;
  tanggalLahir: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan' | '';
  agama: string;
  noHp: string;
  alamat: string;
  asalParoki: string;
  angkatan: string;
  sosialMedia: string;
  statusPekerjaan: string;
  statusKeaktifan: 'Aktif' | 'Alumni';
  divisi: string;
  jabatan: string;
}

function pickColumn(row: Record<string, string>, candidates: string[]): string {
  const entries = Object.entries(row);
  for (const cand of candidates) {
    const found = entries.find(([key]) => key.trim().toLowerCase() === cand.toLowerCase());
    if (found && found[1]) {
      return found[1].trim();
    }
  }
  return '';
}

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  if (typeof val === 'object') {
    if ('text' in val && typeof val.text === 'string') return val.text.trim();
    if ('result' in val && val.result !== undefined) return String(val.result).trim();
    return '';
  }
  return String(val).trim();
}

function parseCsvLines(text: string): Record<string, string>[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitCsvRow = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if ((ch === ',' || ch === ';') && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitCsvRow(lines[0]);
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvRow(lines[i]);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = cols[idx] || '';
    });
    rows.push(obj);
  }
  return rows;
}

function mapRawRowToMember(row: Record<string, string>): ParsedExcelMemberRow | null {
  const nio = pickColumn(row, ['NIO', 'Nomor Induk Organisasi', 'No Induk', 'nio']);
  const nama = pickColumn(row, ['Nama', 'Nama Lengkap', 'nama']);
  if (!nio || !nama) return null;

  const jkRaw = pickColumn(row, ['Jenis Kelamin', 'Gender', 'JK', 'jenisKelamin']).toLowerCase();
  const jenisKelamin: 'Laki-laki' | 'Perempuan' | '' =
    jkRaw.includes('perempuan') || jkRaw === 'p'
      ? 'Perempuan'
      : jkRaw.includes('laki') || jkRaw === 'l'
      ? 'Laki-laki'
      : '';

  const statusRaw = pickColumn(row, [
    'Status Keaktifan',
    'Status',
    'Keaktifan',
    'statusKeaktifan',
  ]).toLowerCase();
  const statusKeaktifan: 'Aktif' | 'Alumni' = statusRaw === 'aktif' ? 'Aktif' : 'Alumni';

  return {
    nio,
    nama,
    tanggalLahir: pickColumn(row, ['Tanggal Lahir', 'Tgl Lahir', 'tanggalLahir']),
    jenisKelamin,
    agama: pickColumn(row, ['Agama', 'agama']) || 'Katolik',
    noHp: pickColumn(row, ['No HP', 'HP', 'WhatsApp', 'Telepon', 'noHp']),
    alamat: pickColumn(row, ['Alamat', 'alamat']),
    asalParoki: pickColumn(row, ['Asal Paroki', 'Paroki', 'asalParoki']),
    angkatan: pickColumn(row, ['Kode Angkatan', 'Angkatan', 'angkatan']),
    sosialMedia: pickColumn(row, ['Sosial Media', 'Sosmed', 'Instagram', 'sosialMedia']),
    statusPekerjaan: pickColumn(row, [
      'Status Pekerjaan / Mahasiswa',
      'Status Pekerjaan',
      'Pekerjaan',
      'Mahasiswa',
      'statusPekerjaan',
    ]),
    statusKeaktifan,
    divisi: pickColumn(row, ['Divisi', 'divisi']),
    jabatan: pickColumn(row, ['Jabatan', 'jabatan']),
  };
}

export async function parseExcelMembersFile(file: File): Promise<ParsedExcelMemberRow[]> {
  if (file.name.toLowerCase().endsWith('.csv')) {
    const text = await file.text();
    return parseCsvLines(text)
      .map(mapRawRowToMember)
      .filter((r): r is ParsedExcelMemberRow => r !== null);
  }

  const buffer = await file.arrayBuffer();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const ws = wb.worksheets[0];
  if (!ws) return [];

  const headers: string[] = [];
  const rawObjects: Record<string, string>[] = [];

  ws.eachRow((row, rowNumber) => {
    if (rowNumber === 1) {
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        headers[colNumber] = cellToString(cell.value);
      });
      return;
    }
    const obj: Record<string, string> = {};
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const h = headers[colNumber];
      if (h) {
        obj[h] = cellToString(cell.value);
      }
    });
    rawObjects.push(obj);
  });

  return rawObjects
    .map(mapRawRowToMember)
    .filter((r): r is ParsedExcelMemberRow => r !== null);
}

function triggerBlobDownload(buffer: ArrayBuffer, filename: string) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function exportMembersToExcel(
  members: MemberRecord[],
  filename = 'data-alumni-dan-pengurus.xlsx'
) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Data_Organisasi');
  ws.columns = [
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
  for (const m of members) {
    ws.addRow(m);
  }
  const buffer = await wb.xlsx.writeBuffer();
  triggerBlobDownload(buffer, filename);
}

export async function downloadExcelTemplate() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Template_Import');
  ws.columns = [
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
  ws.addRow({
    nio: '2022.01.099',
    nama: 'Contoh Nama Alumni',
    tanggalLahir: '2004-05-14',
    jenisKelamin: 'Laki-laki',
    agama: 'Katolik',
    noHp: '0812-0000-0000',
    alamat: 'Jl. Contoh Alamat No. 10, Yogyakarta',
    asalParoki: 'Paroki St. Antonius Kotabaru',
    angkatan: '2022',
    sosialMedia: '@contohakun',
    statusPekerjaan: 'Mahasiswa Teknik Sipil',
    statusKeaktifan: 'Alumni',
    divisi: '',
    jabatan: '',
  });
  const buffer = await wb.xlsx.writeBuffer();
  triggerBlobDownload(buffer, 'template-import-alumni-pengurus.xlsx');
}
