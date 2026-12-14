import React, { useMemo, useState } from 'react';
import {
  UserCheck,
  Lock,
  Search,
  Upload,
  Plus,
  AlertTriangle,
  Clock,
  Flame,
  Edit3,
  Trash2,
} from 'lucide-react';
import {
  getMatrixScore,
  getRiskLevel,
  getDeadlineStatus,
} from '../../utils/riskHelpers';

export default function RiskRegisterView({
  risks,
  settings,
  currentUser,
  permissions,
  onOpenBulkModal,
  onOpenAddRiskModal,
  onEditRisk,
  onDeleteRisk,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterLevel, setFilterLevel] = useState('ALL');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterUnit, setFilterUnit] = useState('ALL');

  const filteredRisks = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return risks.filter((r) => {
      const inhScore = getMatrixScore(settings.matrix, r.inherentProb, r.inherentImpact);
      const levelKey = getRiskLevel(inhScore, settings.thresholds, settings.levelLabels).key;
      const matchesLevel = filterLevel === 'ALL' || levelKey === filterLevel;
      const matchesCat = filterCategory === 'ALL' || r.category === filterCategory;
      const matchesUnit = filterUnit === 'ALL' || r.pic === filterUnit;
      const matchesQuery =
        !q ||
        (r.code || '').toLowerCase().includes(q) ||
        (r.statement || '').toLowerCase().includes(q) ||
        (r.objective || '').toLowerCase().includes(q) ||
        (r.pic || '').toLowerCase().includes(q);
      return matchesLevel && matchesCat && matchesUnit && matchesQuery;
    });
  }, [risks, filterLevel, filterCategory, filterUnit, searchQuery, settings]);

  return (
    <div className="space-y-4">
      {permissions.isUnit && currentUser.unit !== 'Semua Unit' && (
        <div className="rounded-xl border border-emerald-500/30 bg-[var(--accent-emerald-bg)] p-3.5 flex items-center gap-2.5 text-xs text-[var(--text-primary)]">
          <UserCheck className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />
          <span>
            Akses Unit Kerja: Anda dapat melihat seluruh risiko, namun hanya dapat mengedit atau
            menghapus risiko milik <strong>{currentUser.unit}</strong>.
          </span>
        </div>
      )}
      {permissions.isReviewer && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Mode <strong>Reviewer (Hanya Lihat)</strong>: Untuk memberikan masukan atau catatan
            evaluasi, silakan gunakan tab <strong>Monitoring &amp; Reviu</strong>.
          </span>
        </div>
      )}

      {/* Filter & Toolbar */}
      <div className="ui-card p-3.5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari kode, pernyataan risiko, PIC..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs ui-input"
            />
          </div>
          <select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value)}
            className="px-2.5 py-1.5 text-xs ui-input"
          >
            <option value="ALL">Semua Level Inheren</option>
            <option value="veryHigh">{settings.levelLabels.veryHigh}</option>
            <option value="high">{settings.levelLabels.high}</option>
            <option value="medium">{settings.levelLabels.medium}</option>
            <option value="low">{settings.levelLabels.low}</option>
          </select>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-2.5 py-1.5 text-xs ui-input"
          >
            <option value="ALL">Semua Kategori</option>
            {settings.categories.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
          <select
            value={filterUnit}
            onChange={(e) => setFilterUnit(e.target.value)}
            className="px-2.5 py-1.5 text-xs ui-input"
          >
            <option value="ALL">Semua Unit / PIC</option>
            {settings.units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>

        {permissions.canAddRisk && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenBulkModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ui-btn-secondary"
            >
              <Upload className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
              Input Massal (Bulk)
            </button>
            <button
              type="button"
              onClick={onOpenAddRiskModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium ui-btn-primary shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Risiko
            </button>
          </div>
        )}
      </div>

      {/* Risk Register Table */}
      <div className="ui-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--bg-canvas)] text-[var(--text-secondary)] text-[11px] font-semibold uppercase tracking-wider border-b border-[var(--border-subtle)]">
              <tr>
                <th className="py-3 px-3 w-28">Kode</th>
                <th className="py-3 px-3 min-w-[240px]">Pernyataan Risiko &amp; Sasaran</th>
                <th className="py-3 px-3 w-32">Kategori</th>
                <th className="py-3 px-3 w-36 text-center">Inheren</th>
                <th className="py-3 px-3 min-w-[200px]">Rencana Mitigasi (RTP) &amp; PIC</th>
                <th className="py-3 px-3 w-36 text-center">Target Residual</th>
                <th className="py-3 px-3 w-20 text-center print:hidden">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredRisks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[var(--text-secondary)] text-xs">
                    Tidak ada data risiko yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredRisks.map((r) => {
                  const inhScore = getMatrixScore(
                    settings.matrix,
                    r.inherentProb,
                    r.inherentImpact
                  );
                  const resScore = getMatrixScore(
                    settings.matrix,
                    r.residualProb,
                    r.residualImpact
                  );
                  const inhLevel = getRiskLevel(
                    inhScore,
                    settings.thresholds,
                    settings.levelLabels
                  );
                  const resLevel = getRiskLevel(
                    resScore,
                    settings.thresholds,
                    settings.levelLabels
                  );
                  const needMitigation = inhScore >= Number(settings.riskAppetite);
                  const dl = getDeadlineStatus(r.deadline, r.rtpStatus);

                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-[var(--bg-subtle)]/40 align-top transition-colors"
                    >
                      <td className="py-3 px-3">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-mono font-semibold whitespace-nowrap">
                          {r.code}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-[var(--text-primary)] text-xs leading-snug">
                          {r.statement}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                          <span className="font-medium text-[var(--text-primary)]">Sasaran:</span>{' '}
                          {r.objective || '-'}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                          <span className="font-medium text-[var(--text-primary)]">Penyebab:</span>{' '}
                          {r.cause || '-'}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[11px] font-medium">
                          {r.category}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold border tabular-nums ${inhLevel.badgeClass}`}
                        >
                          {inhScore} &bull; {inhLevel.label}
                        </span>
                        <div className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)] mt-1">
                          K:{r.inherentProb} | D:{r.inherentImpact}
                        </div>
                        {needMitigation && (
                          <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md bg-red-500/12 text-red-600 dark:text-red-300 border border-red-500/30 text-[10px] font-semibold">
                            <AlertTriangle className="w-3 h-3" />
                            Wajib Mitigasi
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                          {r.rtp || '-'}
                        </p>
                        <div className="text-[11px] text-[var(--text-secondary)] mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span>
                            <strong className="text-[var(--text-primary)] font-medium">PIC:</strong>{' '}
                            {r.pic || '-'} &bull;{' '}
                            <strong className="text-[var(--text-primary)] font-medium">
                              Tenggat:
                            </strong>{' '}
                            <span className="font-mono tabular-nums">{r.deadline || '-'}</span>
                          </span>
                          {(dl.key === 'overdue' || dl.key === 'due_soon') && (
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold border tabular-nums ${dl.badgeClass}`}
                            >
                              <Clock className="w-2.5 h-2.5" />
                              {dl.label}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold border tabular-nums ${resLevel.badgeClass}`}
                        >
                          {resScore} &bull; {resLevel.label}
                        </span>
                        <div className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)] mt-1">
                          K:{r.residualProb} | D:{r.residualImpact}
                        </div>
                        {r.actualResidualProb && r.actualResidualImpact && (
                          <div className="mt-1 text-[10px] font-mono font-semibold text-[var(--accent-emerald)] tabular-nums">
                            Aktual:{' '}
                            {getMatrixScore(
                              settings.matrix,
                              r.actualResidualProb,
                              r.actualResidualImpact
                            )}
                          </div>
                        )}
                        {(r.lossEvents?.length || 0) > 0 && (
                          <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-orange-500/12 text-orange-600 dark:text-orange-300 border border-orange-500/30 text-[10px] font-mono font-semibold tabular-nums">
                            <Flame className="w-2.5 h-2.5" />
                            {r.lossEvents.length} Insiden
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center print:hidden">
                        {permissions.canEditRisk(r) ? (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditRisk(r)}
                              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-md hover:bg-[var(--bg-subtle)] transition-colors"
                              title="Edit risiko"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteRisk(r.id, r.code)}
                              className="p-1.5 text-[var(--text-secondary)] hover:text-red-500 rounded-md hover:bg-red-500/10 transition-colors"
                              title="Hapus risiko"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span
                            title="Hanya Lihat"
                            className="inline-flex items-center justify-center p-1.5 text-[var(--text-secondary)]/50"
                          >
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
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
