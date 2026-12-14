import { describe, it, expect, afterEach, vi } from 'vitest';
import { MATRIX_PRESETS } from '../constants/defaults';
import {
  generateCategoryCodeFromName,
  normalizeSettings,
  formatRiskCode,
  generateNextRiskCode,
  getMatrixScore,
  getRiskLevel,
  getDeadlineStatus,
} from './riskHelpers';

const STANDARD = MATRIX_PRESETS.standard;

describe('getMatrixScore', () => {
  it('membaca matriks dengan baris = kemungkinan, kolom = dampak', () => {
    const matrix = [
      [1, 2, 3, 4, 5],
      [6, 7, 8, 9, 10],
      [11, 12, 13, 14, 15],
      [16, 17, 18, 19, 20],
      [21, 22, 23, 24, 25],
    ];
    expect(getMatrixScore(matrix, 1, 5)).toBe(5);
    expect(getMatrixScore(matrix, 5, 1)).toBe(21);
    expect(getMatrixScore(matrix, '3', '4')).toBe(14);
  });

  it('membatasi nilai di luar 1–5 ke tepi matriks', () => {
    expect(getMatrixScore(STANDARD.matrix, 9, 9)).toBe(25);
    expect(getMatrixScore(STANDARD.matrix, 0, 0)).toBe(1);
  });

  it('memakai K × D jika matriks tidak ada', () => {
    expect(getMatrixScore(undefined, 3, 4)).toBe(12);
  });
});

describe('getRiskLevel', () => {
  const t = { lowMax: 5, mediumMax: 11, highMax: 15 };

  it.each([
    [1, 'low'],
    [5, 'low'],
    [6, 'medium'],
    [11, 'medium'],
    [12, 'high'],
    [15, 'high'],
    [16, 'veryHigh'],
    [25, 'veryHigh'],
  ])('skor %i → %s (batas inklusif)', (score, key) => {
    expect(getRiskLevel(score, t).key).toBe(key);
  });

  it('memakai label kustom', () => {
    expect(getRiskLevel(20, t, { veryHigh: 'Ekstrem' }).label).toBe('Ekstrem');
  });
});

describe('getDeadlineStatus', () => {
  afterEach(() => vi.useRealTimers());
  const at = (iso) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(`${iso}T10:00:00`));
  };

  it('RTP selesai selalu "done" walau lewat tenggat', () => {
    at('2026-12-14');
    expect(getDeadlineStatus('2020-01-01', 'Selesai').key).toBe('done');
  });

  it('tanpa tenggat atau tanggal rusak → "none"', () => {
    expect(getDeadlineStatus('', 'Belum Jalan').key).toBe('none');
    expect(getDeadlineStatus('bukan-tanggal', 'Belum Jalan').key).toBe('none');
  });

  it('menghitung terlambat, jatuh tempo ≤ 30 hari, dan sesuai jadwal', () => {
    at('2026-12-14');
    expect(getDeadlineStatus('2026-12-13', 'Proses')).toMatchObject({ key: 'overdue', daysDiff: -1 });
    expect(getDeadlineStatus('2026-12-14', 'Proses')).toMatchObject({ key: 'due_soon', daysDiff: 0 });
    expect(getDeadlineStatus('2027-01-13', 'Proses')).toMatchObject({ key: 'due_soon', daysDiff: 30 });
    expect(getDeadlineStatus('2027-01-14', 'Proses')).toMatchObject({ key: 'ontrack', daysDiff: 31 });
  });
});

describe('kode risiko', () => {
  it('generateCategoryCodeFromName: singkatan kata atau 3 huruf pertama', () => {
    expect(generateCategoryCodeFromName('Teknologi Informasi')).toBe('TI');
    expect(generateCategoryCodeFromName('Keuangan')).toBe('KEU');
    expect(generateCategoryCodeFromName('')).toBe('UMM');
  });

  it('formatRiskCode: prefix, kode kategori, separator, nomor 2 digit', () => {
    const cfg = { prefix: 'r', separator: '-', includeCategoryCode: true };
    expect(formatRiskCode(cfg, 'OPS', 3)).toBe('R-OPS-03');
    expect(formatRiskCode({ ...cfg, separator: '/' }, 'OPS', 12)).toBe('R/OPS/12');
    expect(formatRiskCode({ ...cfg, prefix: '', includeCategoryCode: false }, 'OPS', 7)).toBe('07');
  });

  const settings = {
    categories: [
      { name: 'Operasional', code: 'OPS' },
      { name: 'Keuangan', code: 'KEU' },
    ],
    riskCodeConfig: { prefix: 'R', separator: '-', includeCategoryCode: true, numberingMode: 'per_category' },
  };
  const risks = [
    { id: 'a', category: 'Operasional', code: 'R-OPS-01' },
    { id: 'b', category: 'Operasional', code: 'R-OPS-04' },
    { id: 'c', category: 'Keuangan', code: 'R-KEU-02' },
  ];

  it('generateNextRiskCode per kategori melanjutkan nomor terbesar di kategori itu', () => {
    expect(generateNextRiskCode(risks, settings, 'Operasional')).toBe('R-OPS-05');
    expect(generateNextRiskCode(risks, settings, 'Keuangan')).toBe('R-KEU-03');
    expect(generateNextRiskCode([], settings, 'Keuangan')).toBe('R-KEU-01');
  });

  it('generateNextRiskCode global melanjutkan nomor terbesar semua risiko', () => {
    const global = { ...settings, riskCodeConfig: { ...settings.riskCodeConfig, numberingMode: 'global' } };
    expect(generateNextRiskCode(risks, global, 'Keuangan')).toBe('R-KEU-05');
  });

  it('generateNextRiskCode mengabaikan risiko yang sedang diedit', () => {
    expect(generateNextRiskCode(risks, settings, 'Operasional', 'b')).toBe('R-OPS-02');
  });
});

describe('normalizeSettings', () => {
  it('data kosong → pengaturan bawaan', () => {
    expect(normalizeSettings(null).categories.length).toBeGreaterThan(0);
  });

  it('migrasi data lama: kategori string dan riskCodePrefix', () => {
    const s = normalizeSettings({ categories: ['Operasional', 'Hukum'], riskCodePrefix: 'RSK-' });
    expect(s.categories[1]).toEqual({ name: 'Hukum', code: 'HUK' });
    expect(s.riskCodeConfig.prefix).toBe('RSK');
    expect(s.checklistWeights.Ada).toBe(100);
  });
});
