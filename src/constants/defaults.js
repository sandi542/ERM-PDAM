import { hashPasswordLocal } from '../utils/auth';
import packageJson from '../../package.json';

export const APP_NAME = packageJson.build?.productName || 'MR Mandiri';
export const APP_VERSION = packageJson.version || '2.0.0';

export const WORKSPACES_STORAGE_KEY = 'mr_mandiri_workspaces_v5';
export const STORAGE_KEY = 'mr_mandiri_offline_v4';
export const LEGACY_STORAGE_KEY = 'mr_mandiri_offline_v3';
export const SESSION_KEY = 'mr_mandiri_session_v4';
export const MIN_PASSWORD_LENGTH = 8;
export const SIDEBAR_COLLAPSED_KEY = 'mr_mandiri_sidebar_collapsed';

export const ROLE_META = {
  admin: {
    label: 'Admin / Koordinator MR',
    short: 'Admin MR',
    badgeClass:
      'bg-emerald-500/12 text-emerald-700 border-emerald-500/30 dark:bg-emerald-400/15 dark:text-emerald-300 dark:border-emerald-400/30',
    desc: 'Akses penuh ke seluruh modul, pengaturan parameter, backup/restore, dan manajemen akun.',
  },
  unit: {
    label: 'Unit Kerja / Operator',
    short: 'Unit Kerja',
    badgeClass:
      'bg-sky-500/12 text-sky-700 border-sky-500/30 dark:bg-sky-400/15 dark:text-sky-300 dark:border-sky-400/30',
    desc: 'Mengisi checklist, mengelola Risk Register & progres RTP sesuai unitnya. Parameter & catatan reviu terkunci.',
  },
  reviewer: {
    label: 'Pengawas / SPI / Pembina',
    short: 'Reviewer',
    badgeClass:
      'bg-amber-500/12 text-amber-700 border-amber-500/30 dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/30',
    desc: 'Hanya lihat seluruh data risiko & checklist, serta akses penuh menulis pada kolom Catatan Reviu.',
  },
};

// Password bawaan wajib diganti saat login (juga jika admin me-reset ke salah satunya)
const DEFAULT_PASSWORDS = ['admin123', 'unit123', 'review123'];
const DEFAULT_PASSWORD_HASHES = new Set(DEFAULT_PASSWORDS.map(hashPasswordLocal));
export const isDefaultPasswordHash = (hash) => DEFAULT_PASSWORD_HASHES.has(hash);

export const DEFAULT_USERS = [
  {
    id: 'usr-admin',
    username: 'admin',
    passwordHash: hashPasswordLocal('admin123'),
    fullName: 'Admin Koordinator MR',
    role: 'admin',
    unit: 'Semua Unit',
  },
  {
    id: 'usr-unit-ops',
    username: 'unit_ops',
    passwordHash: hashPasswordLocal('unit123'),
    fullName: 'Operator Bagian Operasional',
    role: 'unit',
    unit: 'Bagian Operasional/Teknis',
  },
  {
    id: 'usr-reviewer',
    username: 'reviewer',
    passwordHash: hashPasswordLocal('review123'),
    fullName: 'Tim Pengawas / SPI',
    role: 'reviewer',
    unit: 'Semua Unit',
  },
];

export const MATRIX_PRESETS = {
  impact_weighted: {
    name: 'Penitikberatan Dampak (Model BPKP/Kemenkeu)',
    description: 'Matriks asimetris di mana risiko berdampak tinggi mendapat bobot skor lebih berat.',
    matrix: [
      [1, 3, 5, 8, 20],
      [2, 7, 11, 13, 21],
      [4, 10, 14, 17, 22],
      [6, 12, 16, 19, 24],
      [9, 15, 18, 23, 25],
    ],
    thresholds: { lowMax: 5, mediumMax: 11, highMax: 15 },
    riskAppetite: 12,
  },
  standard: {
    name: 'Perkalian Standar (K × D)',
    description: 'Skor dihitung simetris dari perkalian Kemungkinan × Dampak (1–25).',
    matrix: [
      [1, 2, 3, 4, 5],
      [2, 4, 6, 8, 10],
      [3, 6, 9, 12, 15],
      [4, 8, 12, 16, 20],
      [5, 10, 15, 20, 25],
    ],
    thresholds: { lowMax: 4, mediumMax: 9, highMax: 15 },
    riskAppetite: 12,
  },
};

export const DEFAULT_PROBABILITY_SCALE = [
  { level: 1, label: 'Sangat Jarang', desc: 'Hampir tidak pernah terjadi (< 5% atau < 1x dalam 5 tahun)' },
  { level: 2, label: 'Jarang', desc: 'Jarang terjadi (5% – 20% atau 1x dalam 2–5 tahun)' },
  { level: 3, label: 'Kadang-kadang', desc: 'Mungkin terjadi sesekali (21% – 50% atau 1x dalam 1 tahun)' },
  { level: 4, label: 'Sering', desc: 'Cenderung sering terjadi (51% – 80% atau beberapa kali setahun)' },
  { level: 5, label: 'Sangat Sering', desc: 'Hampir pasti terjadi (> 80% atau terjadi hampir setiap bulan)' },
];

export const DEFAULT_IMPACT_SCALE = [
  { level: 1, label: 'Sangat Rendah', desc: 'Kerugian < Rp 10 juta; gangguan layanan < 2 jam; tanpa keluhan publik' },
  { level: 2, label: 'Rendah', desc: 'Kerugian Rp 10–50 juta; gangguan layanan terbatas; keluhan lokal' },
  { level: 3, label: 'Sedang', desc: 'Kerugian Rp 50–250 juta; gangguan sebagian wilayah; sorotan media lokal' },
  { level: 4, label: 'Tinggi', desc: 'Kerugian Rp 250 juta–1 M; gangguan luas > 24 jam; teguran regulator' },
  { level: 5, label: 'Sangat Tinggi', desc: 'Kerugian > Rp 1 M; layanan lumpuh total; krisis hukum/reputasi berat' },
];

export const DEFAULT_CATEGORIES = [
  { name: 'Operasional', code: 'OPR' },
  { name: 'Keuangan', code: 'KEU' },
  { name: 'Kepatuhan', code: 'KPT' },
  { name: 'Strategis', code: 'STR' },
  { name: 'Reputasi', code: 'REP' },
  { name: 'Kecurangan (Fraud)', code: 'FRD' },
];

export const DEFAULT_RISK_CODE_CONFIG = {
  prefix: 'R',
  separator: '-',
  includeCategoryCode: true,
  numberingMode: 'per_category', // 'per_category' | 'global'
};

export const DEFAULT_UNITS = [
  'Direksi/Pimpinan',
  'Bagian Keuangan',
  'Bagian Operasional/Teknis',
  'Bagian Umum & SDM',
  'SPI/Pengawas Internal',
];

export const DEFAULT_PROFILE = {
  entityName: 'Perumda Air Minum Contoh',
  period: '2026',
  picName: 'Direktur Utama / Ketua Tim MR',
  strategicObjectives: [
    'Menjaga kontinuitas distribusi air bersih 24 jam kepada pelanggan',
    'Mencapai efisiensi penagihan rekening air minimal 92%',
    'Memenuhi standar kualitas air minum sesuai Permenkes',
    'Menjaga citra dan kepercayaan publik terhadap layanan perusahaan',
    'Menjamin ketersediaan sumber air baku jangka panjang',
  ],
};

export function createDefaultSettings() {
  return {
    preset: 'impact_weighted',
    matrix: MATRIX_PRESETS.impact_weighted.matrix.map((row) => [...row]),
    thresholds: { ...MATRIX_PRESETS.impact_weighted.thresholds },
    levelLabels: {
      low: 'Rendah',
      medium: 'Sedang',
      high: 'Tinggi',
      veryHigh: 'Sangat Tinggi',
    },
    riskAppetite: MATRIX_PRESETS.impact_weighted.riskAppetite,
    probabilityScale: DEFAULT_PROBABILITY_SCALE.map((item) => ({ ...item })),
    impactScale: DEFAULT_IMPACT_SCALE.map((item) => ({ ...item })),
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    units: [...DEFAULT_UNITS],
    riskCodeConfig: { ...DEFAULT_RISK_CODE_CONFIG },
    checklistWeights: {
      Ada: 100,
      Proses: 50,
      'Belum Ada': 0,
    },
  };
}

export const DEFAULT_SETTINGS = createDefaultSettings();

export const DEFAULT_CHECKLISTS = [
  {
    id: 'chk-1',
    itemName: 'Kebijakan / Peraturan Direksi tentang Manajemen Risiko',
    status: 'Ada',
    docReference: 'Perdir No. 04 Tahun 2025',
    notes: 'Perlu reviu berkala menyesuaikan target 2026',
  },
  {
    id: 'chk-2',
    itemName: 'SK Pembentukan Tim / Unit Manajemen Risiko',
    status: 'Ada',
    docReference: 'SK Dir No. 12/MR/2025',
    notes: 'Struktur tim sudah ditetapkan lengkap dengan PIC unit',
  },
  {
    id: 'chk-3',
    itemName: 'Pedoman Tata Kelola (Board Manual)',
    status: 'Proses',
    docReference: 'Draf Final v2.1',
    notes: 'Menunggu pengesahan Dewan Pengawas',
  },
  {
    id: 'chk-4',
    itemName: 'Pedoman Perilaku (Code of Conduct)',
    status: 'Ada',
    docReference: 'Perdir No. 08 Tahun 2024',
    notes: 'Sudah disosialisasikan ke seluruh pegawai',
  },
  {
    id: 'chk-5',
    itemName: 'Piagam Audit Internal (Audit Charter)',
    status: 'Proses',
    docReference: 'Draf SPI 2026',
    notes: 'Sedang diselaraskan dengan peran konsultansi MR',
  },
  {
    id: 'chk-6',
    itemName: 'SOP Operasional Utama yang Terdokumentasi',
    status: 'Ada',
    docReference: 'Kompilasi SOP Produksi & Distribusi',
    notes: 'SOP Penagihan & Penanganan Kebocoran tersedia',
  },
  {
    id: 'chk-7',
    itemName: 'Program Sosialisasi / Dokumentasi Budaya Risiko',
    status: 'Belum Ada',
    docReference: '-',
    notes: 'Belum ada agenda pelatihan rutin tahunan',
  },
  {
    id: 'chk-8',
    itemName: 'Daftar Kepatuhan Regulasi (Regulatory Checklist)',
    status: 'Belum Ada',
    docReference: '-',
    notes: 'Perlu inventarisasi peraturan teknis & perpajakan',
  },
];

export const DEFAULT_RISKS = [
  {
    id: 'rsk-1',
    code: 'R-OPR-01',
    objective: 'Menjaga kontinuitas distribusi air bersih 24 jam kepada pelanggan',
    category: 'Operasional',
    statement: 'Tingkat kehilangan air (NRW) melebihi ambang batas akibat kebocoran pipa transmisi utama',
    cause: 'Usia pipa distribusi di atas 15 tahun dan tekanan air tidak merata',
    impact: 'Penurunan pendapatan air dan meningkatnya keluhan pelanggan',
    inherentProb: 4,
    inherentImpact: 5,
    existingControl: 'Perbaikan reaktif saat ada laporan kebocoran dari masyarakat',
    rtp: 'Pemasangan District Metered Area (DMA) dan program peremajaan pipa prioritas',
    pic: 'Bagian Operasional/Teknis',
    deadline: '2026-09-30',
    residualProb: 2,
    residualImpact: 4,
    rtpStatus: 'Berjalan',
    rtpEvidence: 'Survei 3 titik DMA selesai, pengadaan pipa tahap I berjalan',
    reviewNotes: 'Pastikan realisasi anggaran peremajaan pipa dipantau tiap triwulan.',
  },
  {
    id: 'rsk-2',
    code: 'R-KEU-01',
    objective: 'Mencapai efisiensi penagihan rekening air minimal 92%',
    category: 'Keuangan',
    statement: 'Meningkatnya piutang tak tertagih dari segmen pelanggan rumah tangga & niaga',
    cause: 'Kurangnya kanal pembayaran digital dan keterlambatan pemutusan sambungan menunggak',
    impact: 'Terganggunya arus kas operasional (Cash Ratio menurun)',
    inherentProb: 4,
    inherentImpact: 4,
    existingControl: 'Penagihan langsung oleh petugas loket dan surat peringatan manual',
    rtp: 'Integrasi pembayaran QRIS/Virtual Account dan otomatisasi notifikasi tunggakan via WhatsApp',
    pic: 'Bagian Keuangan',
    deadline: '2026-06-30',
    residualProb: 2,
    residualImpact: 3,
    rtpStatus: 'Selesai',
    rtpEvidence: 'Kerja sama VA Bank Daerah aktif sejak Maret 2026',
    reviewNotes: 'Sangat baik. Evaluasi efektivitas penurunan umur piutang di semester II.',
  },
  {
    id: 'rsk-3',
    code: 'R-KPT-01',
    objective: 'Memenuhi standar kualitas air minum sesuai Permenkes',
    category: 'Kepatuhan',
    statement: 'Kualitas air produksi tidak memenuhi baku mutu kekeruhan saat musim hujan ekstrem',
    cause: 'Tingginya sedimentasi air baku sungai dan keterbatasan kapasitas bak pengendap',
    impact: 'Risiko sanksi regulator dan hilangnya kepercayaan pelanggan',
    inherentProb: 3,
    inherentImpact: 4,
    existingControl: 'Uji laboratorium harian di instalasi pengolahan air (IPA)',
    rtp: 'Pengurasan berkala intake & penambahan stok koagulan cadangan sebelum musim hujan',
    pic: 'Bagian Operasional/Teknis',
    deadline: '2026-08-15',
    residualProb: 2,
    residualImpact: 3,
    rtpStatus: 'Berjalan',
    rtpEvidence: 'Jadwal pengurasan triwulanan sudah ditetapkan',
    reviewNotes: 'Lengkapi berita acara uji lab eksternal secara berkala.',
  },
  {
    id: 'rsk-4',
    code: 'R-REP-01',
    objective: 'Menjaga citra dan kepercayaan publik terhadap layanan perusahaan',
    category: 'Reputasi',
    statement: 'Pemberitaan negatif di media sosial akibat lambatnya respons penanganan gangguan aliran',
    cause: 'Belum terintegrasinya sistem pencatatan pengaduan pelanggan dengan tim teknis lapangan',
    impact: 'Menurunnya tingkat kepuasan pelanggan dan tekanan dari pemangku kepentingan daerah',
    inherentProb: 3,
    inherentImpact: 3,
    existingControl: 'Layanan pengaduan via telepon kantor dan WhatsApp admin',
    rtp: 'Penerapan SLA penanganan pengaduan maks. 1x24 jam dan publikasi informasi gangguan proaktif',
    pic: 'Bagian Umum & SDM',
    deadline: '2026-07-31',
    residualProb: 2,
    residualImpact: 2,
    rtpStatus: 'Belum Jalan',
    rtpEvidence: '-',
    reviewNotes: 'Perlu segera disusun SOP SLA pengaduan pelanggan.',
  },
  {
    id: 'rsk-5',
    code: 'R-STR-01',
    objective: 'Menjamin ketersediaan sumber air baku jangka panjang',
    category: 'Strategis',
    statement: 'Penurunan debit mata air utama saat musim kemarau panjang',
    cause: 'Perubahan tata guna lahan di daerah tangkapan air (catchment area)',
    impact: 'Berkurangnya kapasitas produksi air bersih di wilayah layanan utama',
    inherentProb: 1,
    inherentImpact: 5,
    existingControl: 'Pengaturan jadwal penggiliran aliran saat debit turun',
    rtp: 'Koordinasi konservasi hulu dengan Pemda dan kajian sumber air baku alternatif',
    pic: 'Direksi/Pimpinan',
    deadline: '2026-11-30',
    residualProb: 1,
    residualImpact: 4,
    rtpStatus: 'Berjalan',
    rtpEvidence: 'MoU penghijauan daerah tangkapan air dalam tahap finalisasi',
    reviewNotes: 'Meskipun jarang, dampaknya sangat tinggi sehingga tetap menjadi prioritas.',
  },
];
