import { describe, it, expect } from 'vitest';
import { diffRisks, appendAudit, buildAuditExportRows } from './auditLog';

const base = { id: 'rsk-1', code: 'R-OPR-01', statement: 'Pipa bocor', rtpStatus: 'Belum Jalan', inherentProb: 3 };
const admin = { username: 'admin', fullName: 'Admin' };
const t0 = '2026-12-14T10:00:00.000Z';
const t1 = '2026-12-14T10:01:00.000Z';
const t5 = '2026-12-14T10:05:00.000Z';

describe('diffRisks', () => {
  it('mendeteksi tambah, ubah, dan hapus', () => {
    const added = { id: 'rsk-2', code: 'R-KEU-01', statement: 'Piutang' };
    const entries = diffRisks([base], [{ ...base, rtpStatus: 'Berjalan' }, added]);
    expect(entries).toEqual([
      {
        action: 'ubah',
        riskId: 'rsk-1',
        riskCode: 'R-OPR-01',
        statement: 'Pipa bocor',
        changes: [{ field: 'rtpStatus', from: 'Belum Jalan', to: 'Berjalan' }],
      },
      { action: 'tambah', riskId: 'rsk-2', riskCode: 'R-KEU-01', statement: 'Piutang', changes: [] },
    ]);
    expect(diffRisks([base], [])[0]).toMatchObject({ action: 'hapus', riskCode: 'R-OPR-01' });
  });

  it('mengabaikan perbedaan kosong vs null dan angka vs teks angka', () => {
    expect(diffRisks([base], [{ ...base, inherentProb: '3', actualResidualProb: null }])).toEqual([]);
  });

  it('meringkas array (kejadian risiko) sebagai jumlah item', () => {
    const [entry] = diffRisks([base], [{ ...base, lossEvents: [{ id: 'lev-1' }] }]);
    expect(entry.changes).toEqual([{ field: 'lossEvents', from: '', to: '1 item' }]);
  });
});

describe('appendAudit', () => {
  const edit = (from, to) => [
    { action: 'ubah', riskId: 'rsk-1', riskCode: 'R-OPR-01', changes: [{ field: 'reviewNotes', from, to }] },
  ];

  it('menambahkan pelaku dan waktu', () => {
    const [entry] = appendAudit([], edit('', 'a'), admin, t0);
    expect(entry).toMatchObject({ at: t0, user: 'admin', userName: 'Admin', action: 'ubah' });
  });

  it('menggabungkan ketikan beruntun dalam 2 menit, mempertahankan nilai awal', () => {
    let log = appendAudit([], edit('', 'a'), admin, t0);
    log = appendAudit(log, edit('a', 'ab'), admin, t1);
    expect(log).toHaveLength(1);
    expect(log[0].changes[0]).toEqual({ field: 'reviewNotes', from: '', to: 'ab' });
    expect(log[0].at).toBe(t1);
  });

  it('tidak menggabungkan jika lewat 2 menit atau user berbeda', () => {
    let log = appendAudit([], edit('', 'a'), admin, t0);
    expect(appendAudit(log, edit('a', 'ab'), admin, t5)).toHaveLength(2);
    expect(appendAudit(log, edit('a', 'ab'), { username: 'reviewer' }, t1)).toHaveLength(2);
  });

  it('menghapus entri jika nilai kembali seperti semula', () => {
    let log = appendAudit([], edit('', 'a'), admin, t0);
    log = appendAudit(log, edit('a', ''), admin, t1);
    expect(log).toEqual([]);
  });

  it('tidak mengubah log jika tidak ada entri', () => {
    const log = [];
    expect(appendAudit(log, [], admin, t0)).toBe(log);
  });
});

describe('buildAuditExportRows', () => {
  it('menghasilkan 1 baris per perubahan field, urutan terbaru di atas, dan 1 baris kosong untuk tambah/hapus', () => {
    const entries = [
      {
        id: 'aud-1',
        at: t0,
        user: 'admin',
        userName: 'Admin Koordinator',
        action: 'tambah',
        riskId: 'rsk-1',
        riskCode: 'R-OPR-01',
        statement: 'Pipa bocor',
        changes: [],
      },
      {
        id: 'aud-2',
        at: t1,
        user: 'reviewer',
        userName: 'Tim SPI',
        action: 'ubah',
        riskId: 'rsk-1',
        riskCode: 'R-OPR-01',
        statement: 'Pipa bocor',
        changes: [
          { field: 'rtpStatus', from: 'Belum Jalan', to: 'Berjalan' },
          { field: 'reviewNotes', from: '', to: 'Perlu bukti foto' },
          { field: 'customField', from: 'lama', to: 'baru' },
        ],
      },
      {
        id: 'aud-3',
        at: t5,
        user: 'admin',
        userName: 'Admin Koordinator',
        action: 'hapus',
        riskId: 'rsk-2',
        riskCode: 'R-KEU-01',
        statement: 'Piutang',
        changes: [],
      },
    ];

    const rows = buildAuditExportRows(entries);
    expect(rows).toHaveLength(5);

    // Terbaru di atas: hapus (t5), lalu 3 baris ubah (t1), lalu tambah (t0)
    expect(rows[0]).toMatchObject({
      no: 1,
      user: 'Admin Koordinator (@admin)',
      action: 'Hapus',
      riskCode: 'R-KEU-01',
      field: '',
      from: '',
      to: '',
    });
    expect(rows[0].time).toBeInstanceOf(Date);
    expect(rows[0].time.toISOString()).toBe(t5);

    expect(rows.slice(1, 4).map((r) => [r.no, r.action, r.field, r.from, r.to])).toEqual([
      [2, 'Ubah', 'Status RTP', 'Belum Jalan', 'Berjalan'],
      [3, 'Ubah', 'Catatan Reviu', '', 'Perlu bukti foto'],
      [4, 'Ubah', 'customField', 'lama', 'baru'],
    ]);

    expect(rows[4]).toMatchObject({
      no: 5,
      action: 'Tambah',
      riskCode: 'R-OPR-01',
      field: '',
      from: '',
      to: '',
    });
  });

  it('mempertahankan teks yang diawali "=" sebagai string biasa, bukan objek formula', () => {
    const entries = [
      {
        id: 'aud-formula',
        at: t0,
        user: 'admin',
        userName: 'Admin',
        action: 'ubah',
        riskId: 'rsk-1',
        riskCode: 'R-OPR-01',
        statement: '=SUM(A1:A5)',
        changes: [{ field: 'reviewNotes', from: '=1+1', to: '=HYPERLINK("http://x")' }],
      },
    ];
    const [row] = buildAuditExportRows(entries);
    expect(typeof row.statement).toBe('string');
    expect(typeof row.from).toBe('string');
    expect(typeof row.to).toBe('string');
    expect(row.statement).toBe('=SUM(A1:A5)');
    expect(row.from).toBe('=1+1');
    expect(row.to).toBe('=HYPERLINK("http://x")');
  });
});
