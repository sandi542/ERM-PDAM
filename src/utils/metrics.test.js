import { describe, it, expect, afterEach, vi } from 'vitest';
import { MATRIX_PRESETS } from '../constants/defaults';
import { computeMetrics } from './metrics';

const settings = {
  matrix: MATRIX_PRESETS.standard.matrix,
  thresholds: { lowMax: 4, mediumMax: 9, highMax: 15 },
  riskAppetite: 12,
  checklistWeights: { Ada: 100, Proses: 50, 'Belum Ada': 0 },
  categories: [
    { name: 'Operasional', code: 'OPS' },
    { name: 'Keuangan', code: 'KEU' },
  ],
};

const risks = [
  // skor inheren 20 (sangat tinggi, di atas selera), residual 6 (sedang)
  {
    category: 'Operasional',
    inherentProb: 4,
    inherentImpact: 5,
    residualProb: 2,
    residualImpact: 3,
    rtp: 'Mitigasi A',
    rtpStatus: 'Selesai',
    deadline: '2026-01-01',
    actualResidualProb: 4,
    actualResidualImpact: 4,
    lossEvents: [{ financialLoss: 1000000 }, { financialLoss: '250000' }],
  },
  // skor inheren 12 (tinggi, tepat di selera), residual 12 (tinggi)
  {
    category: 'Operasional',
    inherentProb: 3,
    inherentImpact: 4,
    residualProb: 3,
    residualImpact: 4,
    rtp: 'Mitigasi B',
    rtpStatus: 'Proses',
    deadline: '2026-12-01',
  },
  // skor inheren 4 (rendah), tanpa RTP
  {
    category: 'Keuangan',
    inherentProb: 2,
    inherentImpact: 2,
    residualProb: 1,
    residualImpact: 1,
    rtp: '  ',
    rtpStatus: 'Belum Jalan',
    deadline: '2026-01-01',
  },
];

const checklists = [{ status: 'Ada' }, { status: 'Proses' }, { status: 'Belum Ada' }];

describe('computeMetrics', () => {
  afterEach(() => vi.useRealTimers());

  it('menghitung ringkasan dasbor', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-14T10:00:00'));
    const m = computeMetrics(risks, checklists, settings);

    expect(m).toMatchObject({
      totalRisks: 3,
      aboveAppetite: 2, // skor >= 12
      highInherentCount: 2,
      highResidualCount: 1,
      evaluatedActualCount: 1,
      highActualCount: 1, // 4×4 = 16
      totalLossEvents: 2,
      totalFinancialLoss: 1250000,
      checklistScore: 50, // (100 + 50 + 0) / 3
      rtpTotal: 2, // RTP berisi spasi saja tidak dihitung
      rtpDone: 1,
      rtpProgress: 50,
      overdueCount: 1, // risiko B lewat 1 Des; risiko A sudah selesai
      dueSoonCount: 0,
    });
    expect(m.categoryCounts).toEqual([
      { name: 'Operasional', code: 'OPS', count: 2 },
      { name: 'Keuangan', code: 'KEU', count: 1 },
    ]);
  });

  it('data kosong tidak menghasilkan NaN', () => {
    const m = computeMetrics([], [], settings);
    expect(m.checklistScore).toBe(0);
    expect(m.rtpProgress).toBe(0);
    expect(m.totalFinancialLoss).toBe(0);
  });
});
