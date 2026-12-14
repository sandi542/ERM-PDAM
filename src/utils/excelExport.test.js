import { describe, it, expect } from 'vitest';
import { toExcelLocalDate } from './excelExport';

describe('toExcelLocalDate', () => {
  it('menggeser waktu agar komponen UTC sama dengan jam lokal (Excel tanpa zona waktu)', () => {
    const d = new Date('2026-12-14T11:30:00.000Z');
    const shifted = toExcelLocalDate(d);
    expect(shifted.getUTCHours()).toBe(d.getHours());
    expect(shifted.getUTCMinutes()).toBe(d.getMinutes());
    expect(shifted.getUTCDate()).toBe(d.getDate());
  });
});
