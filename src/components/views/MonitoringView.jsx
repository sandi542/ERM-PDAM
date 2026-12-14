import React, { useMemo, useState } from 'react';
import { Info, Search, Clock, Flame } from 'lucide-react';
import {
  getMatrixScore,
  getRiskLevel,
  getDeadlineStatus,
} from '../../utils/riskHelpers';

export default function MonitoringView({
  risks,
  settings,
  metrics,
  permissions,
  monDeadline,
  onChangeMonDeadline,
  onUpdateRiskInline,
  onOpenEvalModal,
}) {
  const [monSearch, setMonSearch] = useState('');
  const [monUnit, setMonUnit] = useState('ALL');
  const [monStatus, setMonStatus] = useState('ALL');

  const risksWithRtpList = useMemo(
    () => risks.filter((r) => r.rtp && r.rtp.trim() !== ''),
    [risks]
  );

  const filteredMonitoringRisks = useMemo(() => {
    const q = monSearch.toLowerCase().trim();
    return risksWithRtpList.filter((r) => {
      const matchesUnit = monUnit === 'ALL' || r.pic === monUnit;
      const matchesStatus = monStatus === 'ALL' || r.rtpStatus === monStatus;
      const dlStatus = getDeadlineStatus(r.deadline, r.rtpStatus).key;
      const matchesDeadline =
        monDeadline === 'ALL' ||
        (monDeadline === 'OVERDUE' && dlStatus === 'overdue') ||
        (monDeadline === 'DUE_SOON' && dlStatus === 'due_soon');
      const matchesQuery =
        !q ||
        (r.code || '').toLowerCase().includes(q) ||
        (r.statement || '').toLowerCase().includes(q) ||
        (r.rtp || '').toLowerCase().includes(q) ||
        (r.pic || '').toLowerCase().includes(q);
      return matchesUnit && matchesStatus && matchesDeadline && matchesQuery;
    });
  }, [risksWithRtpList, monUnit, monStatus, monDeadline, monSearch]);

  return (
    <div className="space-y-4">
      <div className="ui-card p-3.5 flex items-start gap-2.5 bg-[var(--bg-surface)]">
        <Info className="w-4 h-4 text-[var(--accent-emerald)] shrink-0 mt-0.5" />
        <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)] font-semibold">
            Panduan Monitoring &amp; Reviu:
          </strong>{' '}
          Perbarui status RTP, bukti tindak lanjut, serta catat{' '}
          <strong className="text-[var(--text-primary)] font-medium">
            Kejadian Risiko (Loss Event)
          </strong>{' '}
          dan{' '}
          <strong className="text-[var(--text-primary)] font-medium">Skor Residual Aktual</strong>.
          Kolom{' '}
          <strong className="text-[var(--text-primary)] font-medium">Catatan Reviu</strong>{' '}
          tersedia khusus bagi pengawas internal, SPI, atau pembina.
        </div>
      </div>

      {/* Bilah Filter Monitoring & Reviu */}
      <div className="ui-card p-3.5 flex flex-wrap items-center gap-2 print:hidden">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari kode, risiko, RTP, PIC..."
            value={monSearch}
            onChange={(e) => setMonSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs ui-input"
          />
        </div>
        <select
          value={monUnit}
          onChange={(e) => setMonUnit(e.target.value)}
          className="px-2.5 py-1.5 text-xs ui-input"
        >
          <option value="ALL">Semua Unit / PIC</option>
          {settings.units.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
        <select
          value={monStatus}
          onChange={(e) => setMonStatus(e.target.value)}
          className="px-2.5 py-1.5 text-xs ui-input"
        >
          <option value="ALL">Semua Status RTP</option>
          <option value="Belum Jalan">Belum Jalan</option>
          <option value="Berjalan">Berjalan</option>
          <option value="Selesai">Selesai</option>
        </select>
        <select
          value={monDeadline}
          onChange={(e) => onChangeMonDeadline(e.target.value)}
          className="px-2.5 py-1.5 text-xs ui-input"
        >
          <option value="ALL">Semua Tenggat</option>
          <option value="OVERDUE">Terlambat ({metrics.overdueCount})</option>
          <option value="DUE_SOON">Segera Jatuh Tempo ({metrics.dueSoonCount})</option>
        </select>
        {(monSearch || monUnit !== 'ALL' || monStatus !== 'ALL' || monDeadline !== 'ALL') && (
          <button
            type="button"
            onClick={() => {
              setMonSearch('');
              setMonUnit('ALL');
              setMonStatus('ALL');
              onChangeMonDeadline('ALL');
            }}
            className="px-2.5 py-1.5 text-xs font-medium text-[var(--accent-emerald)] hover:underline"
          >
            Reset Filter
          </button>
        )}
      </div>

      <div className="ui-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--bg-canvas)] text-[var(--text-secondary)] text-[11px] font-semibold uppercase tracking-wider border-b border-[var(--border-subtle)]">
              <tr>
                <th className="py-3 px-3 w-28">Kode</th>
                <th className="py-3 px-3 min-w-[220px]">Risiko &amp; Rencana Mitigasi (RTP)</th>
                <th className="py-3 px-3 w-40">PIC &amp; Tenggat</th>
                <th className="py-3 px-3 w-40">Status RTP &amp; Evaluasi</th>
                <th className="py-3 px-3 min-w-[200px]">Progres / Bukti Tindak Lanjut</th>
                <th className="py-3 px-3 min-w-[220px]">Catatan Reviu (Pengawas/Auditor)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredMonitoringRisks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[var(--text-secondary)] text-xs">
                    Tidak ada data monitoring RTP yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredMonitoringRisks.map((r) => {
                  const inhScore = getMatrixScore(
                    settings.matrix,
                    r.inherentProb,
                    r.inherentImpact
                  );
                  const dlStatus = getDeadlineStatus(r.deadline, r.rtpStatus);
                  const hasActual = Boolean(r.actualResidualProb && r.actualResidualImpact);
                  const actualScore = hasActual
                    ? getMatrixScore(
                        settings.matrix,
                        r.actualResidualProb,
                        r.actualResidualImpact
                      )
                    : null;
                  const lossCount = r.lossEvents?.length || 0;

                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-[var(--bg-subtle)]/40 align-top transition-colors"
                    >
                      <td className="py-3 px-3">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-mono font-semibold whitespace-nowrap">
                          {r.code}
                        </span>
                        <div className="mt-1.5">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border tabular-nums ${
                              getRiskLevel(inhScore, settings.thresholds, settings.levelLabels)
                                .badgeClass
                            }`}
                          >
                            Inheren {inhScore}
                          </span>
                        </div>
                        {hasActual && (
                          <div className="mt-1">
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border tabular-nums ${
                                getRiskLevel(actualScore, settings.thresholds, settings.levelLabels)
                                  .badgeClass
                              }`}
                            >
                              Aktual {actualScore}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-xs font-semibold text-[var(--text-primary)] leading-snug">
                          {r.statement}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] mt-1.5 p-2 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                          <strong className="text-[var(--text-primary)] font-medium">RTP:</strong>{' '}
                          {r.rtp}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-xs text-[var(--text-secondary)]">
                        <p className="font-medium text-[var(--text-primary)]">{r.pic || '-'}</p>
                        <p className="mt-1 font-mono text-[11px] tabular-nums">
                          {r.deadline || '-'}
                        </p>
                        {(dlStatus.key === 'overdue' || dlStatus.key === 'due_soon') && (
                          <span
                            className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border tabular-nums ${dlStatus.badgeClass}`}
                          >
                            <Clock className="w-3 h-3" />
                            {dlStatus.label}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 space-y-2">
                        <select
                          disabled={!permissions.canEditRtpProgress(r)}
                          value={r.rtpStatus}
                          onChange={(e) => onUpdateRiskInline(r.id, 'rtpStatus', e.target.value)}
                          className={`w-full text-xs font-semibold rounded-lg px-2.5 py-1.5 border outline-none disabled:opacity-75 ${
                            r.rtpStatus === 'Selesai'
                              ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                              : r.rtpStatus === 'Berjalan'
                              ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                          }`}
                        >
                          <option value="Belum Jalan">Belum Jalan</option>
                          <option value="Berjalan">Berjalan</option>
                          <option value="Selesai">Selesai</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => onOpenEvalModal(r.id)}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300 hover:bg-orange-500/20 text-[11px] font-medium transition-colors tabular-nums"
                        >
                          <Flame className="w-3.5 h-3.5 shrink-0" />
                          <span>Kejadian ({lossCount}) &amp; Aktual</span>
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        <textarea
                          rows={3}
                          disabled={!permissions.canEditRtpProgress(r)}
                          placeholder="Tuliskan progres atau nomor bukti tindak lanjut..."
                          value={r.rtpEvidence}
                          onChange={(e) => onUpdateRiskInline(r.id, 'rtpEvidence', e.target.value)}
                          className="w-full text-xs p-2 resize-y ui-input"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <textarea
                          rows={3}
                          disabled={!permissions.canEditReviewNotes}
                          placeholder={
                            permissions.canEditReviewNotes
                              ? 'Catatan evaluasi dari pengawas / auditor...'
                              : 'Hanya dapat diisi oleh Pengawas / SPI...'
                          }
                          value={r.reviewNotes}
                          onChange={(e) => onUpdateRiskInline(r.id, 'reviewNotes', e.target.value)}
                          className="w-full text-xs p-2 resize-y rounded-lg border border-amber-500/30 bg-amber-500/8 dark:bg-amber-500/10 text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] outline-none focus:border-amber-500 disabled:bg-[var(--bg-subtle)] disabled:border-[var(--border-subtle)] disabled:text-[var(--text-secondary)]"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
