import { describe, it, expect } from 'vitest';
import { clampScale1To5, parseDelimitedText, parseBulkRiskRows } from './bulkImport';

describe('clampScale1To5', () => {
  it('membatasi ke 1–5 dan memakai fallback untuk nilai bukan angka', () => {
    expect(clampScale1To5('4')).toBe(4);
    expect(clampScale1To5('9')).toBe(5);
    expect(clampScale1To5('0')).toBe(1);
    expect(clampScale1To5('', 2)).toBe(2);
    expect(clampScale1To5('abc')).toBe(3);
  });
});

describe('parseDelimitedText', () => {
  it('mendeteksi tab (copy-paste dari Excel)', () => {
    expect(parseDelimitedText('a\tb\nc\td')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });

  it('mendeteksi titik koma (CSV Excel Indonesia) dan koma', () => {
    expect(parseDelimitedText('a;b,c;x\nd;e;f')).toEqual([
      ['a', 'b,c', 'x'],
      ['d', 'e', 'f'],
    ]);
    expect(parseDelimitedText('a,b\r\nc,d')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });

  it('menangani tanda kutip, kutip ganda, dan baris baru di dalam sel', () => {
    expect(parseDelimitedText('"x, y","kata ""kutip""","baris1\nbaris2"')).toEqual([
      ['x, y', 'kata "kutip"', 'baris1\nbaris2'],
    ]);
  });

  it('membuang BOM dan baris kosong', () => {
    expect(parseDelimitedText('﻿a,b\n\n,\nc,d\n')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
    expect(parseDelimitedText('   ')).toEqual([]);
  });
});

describe('parseBulkRiskRows', () => {
  const settings = {
    categories: [
      { name: 'Operasional', code: 'OPS' },
      { name: 'Keuangan', code: 'KEU' },
    ],
    units: ['Bagian Umum', 'Bagian Keuangan'],
    riskCodeConfig: { prefix: 'R', separator: '-', includeCategoryCode: true, numberingMode: 'per_category' },
  };
  const profile = { period: '2026', strategicObjectives: ['Sasaran A'] };
  const header = 'Kode\tKategori\tSasaran\tPernyataan\tPenyebab\tDampak\tK\tD';
  const parse = (rows, extra = {}) =>
    parseBulkRiskRows({
      rawText: [header, ...rows].join('\n'),
      hasHeader: true,
      settings,
      profile,
      existingRisks: [{ category: 'Operasional', code: 'R-OPS-03' }],
      isUnitRole: false,
      currentUser: null,
      ...extra,
    });

  it('mengisi kode otomatis melanjutkan nomor yang sudah ada per kategori', () => {
    const rows = parse(['\tOperasional\t\tRisiko 1', '\tKEU\t\tRisiko 2', '\tOperasional\t\tRisiko 3']);
    expect(rows.map((r) => r.data.code)).toEqual(['R-OPS-04', 'R-KEU-01', 'R-OPS-05']);
    expect(rows[1].data.category).toBe('Keuangan'); // cocok lewat kode kategori
  });

  it('memakai nilai bawaan untuk kolom kosong', () => {
    const [row] = parse(['X-1\tOperasional\t\tRisiko\t\t\t5\t4']);
    expect(row.data).toMatchObject({
      code: 'X-1',
      objective: 'Sasaran A',
      inherentProb: 5,
      inherentImpact: 4,
      residualProb: 4,
      residualImpact: 3,
      pic: 'Bagian Umum',
      deadline: '2026-12-31',
      rtpStatus: 'Belum Jalan',
    });
  });

  it('menandai baris tanpa pernyataan sebagai tidak valid, kategori tak dikenal sebagai peringatan', () => {
    const [bad, warn] = parse(['\tOperasional\t\t', '\tTidak Ada\t\tRisiko']);
    expect(bad.valid).toBe(false);
    expect(bad.errors).toContain('Pernyataan risiko kosong');
    expect(warn.valid).toBe(true);
    expect(warn.data.category).toBe('Operasional');
    expect(warn.warnings[0]).toMatch(/Tidak Ada/);
  });

  it('akun unit yang dibatasi selalu memakai unitnya sendiri sebagai PIC', () => {
    const cols = ['', 'Operasional', '', 'Risiko', '', '', '', '', '', '', 'Bagian Umum'];
    const [row] = parse([cols.join('\t')], {
      isUnitRole: true,
      currentUser: { unit: 'Bagian Keuangan' },
    });
    expect(row.data.pic).toBe('Bagian Keuangan');
  });
});
