import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  AlertTriangle,
  ClipboardCheck,
  CheckCircle2,
  Clock,
  TrendingDown,
  Flame,
  Info,
  LayoutDashboard,
  Tags,
  ArrowUpRight,
  X,
} from 'lucide-react';
import {
  getMatrixScore,
  getRiskLevel,
  formatRupiah,
  groupRisksByCell,
} from '../../utils/riskHelpers';

export default function DashboardView({
  risks,
  settings,
  metrics,
  activePresetLabel,
  permissions,
  onNavigateMonitoring,
  onNavigateSettingsMatrix,
  onEditRisk,
}) {
  const [heatmapMode, setHeatmapMode] = useState('inherent');
  const [selectedCell, setSelectedCell] = useState(null);

  const cellRiskMap = useMemo(
    () => groupRisksByCell(risks, heatmapMode),
    [risks, heatmapMode]
  );

  const selectedCellRisks = useMemo(() => {
    if (!selectedCell) return [];
    return cellRiskMap.get(`${selectedCell.prob}-${selectedCell.impact}`) || [];
  }, [cellRiskMap, selectedCell]);

  const maxCategoryCount = useMemo(
    () => Math.max(1, ...metrics.categoryCounts.map((c) => c.count)),
    [metrics.categoryCounts]
  );

  return (
    <div className="space-y-5">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ui-card p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Total Risiko
            </span>
            <div className="p-1.5 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
              {metrics.totalRisks}
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Risiko teridentifikasi aktif
            </p>
          </div>
        </div>

        <div className="ui-card p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Wajib Mitigasi
            </span>
            <div className="p-1.5 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-semibold font-mono tabular-nums text-red-600 dark:text-red-400">
              {metrics.aboveAppetite}
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1 tabular-nums">
              Skor inheren &ge; <span className="font-mono">{settings.riskAppetite}</span> (Appetite)
            </p>
          </div>
        </div>

        <div className="ui-card p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Infrastruktur MR
            </span>
            <div className="p-1.5 rounded-lg bg-[var(--accent-emerald-bg)] text-[var(--accent-emerald)]">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-semibold font-mono tabular-nums text-[var(--accent-emerald)]">
              {metrics.checklistScore}%
            </p>
            <div className="w-full bg-[var(--bg-subtle)] h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-[var(--accent-emerald)] h-full rounded-full transition-all duration-300"
                style={{ width: `${metrics.checklistScore}%` }}
              />
            </div>
          </div>
        </div>

        <div className="ui-card p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Penyelesaian RTP
            </span>
            <div className="p-1.5 rounded-lg bg-[var(--accent-emerald-bg)] text-[var(--accent-emerald)]">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
              {metrics.rtpProgress}%
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1 tabular-nums">
              <span className="font-mono">{metrics.rtpDone}/{metrics.rtpTotal}</span> rencana mitigasi selesai
            </p>
          </div>
        </div>
      </div>

      {/* Peringatan Tenggat Overdue */}
      {(metrics.overdueCount > 0 || metrics.dueSoonCount > 0) && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/8 dark:bg-red-500/12 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-[var(--text-primary)]">
            <Clock className="w-4 h-4 text-red-500 shrink-0" />
            <span className="tabular-nums">
              <strong className="font-semibold">Peringatan Tenggat RTP:</strong>{' '}
              {metrics.overdueCount > 0 && (
                <span className="font-mono font-semibold text-red-600 dark:text-red-400">
                  {metrics.overdueCount} terlambat
                </span>
              )}
              {metrics.overdueCount > 0 && metrics.dueSoonCount > 0 && ' · '}
              {metrics.dueSoonCount > 0 && (
                <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {metrics.dueSoonCount} jatuh tempo &le; 30 hari
                </span>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              onNavigateMonitoring(metrics.overdueCount > 0 ? 'OVERDUE' : 'DUE_SOON')
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium transition-colors print:hidden"
          >
            <span>Pantau di Monitoring</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Secondary Insight Row: Penurunan Risiko & Loss Event */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="ui-card p-4 flex items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
              <TrendingDown className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />
              <span className="truncate">Penurunan Risiko Tinggi / Sangat Tinggi</span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Perbandingan risiko ekstrem dari Inheren ke Target &amp; Aktual.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-center shrink-0 font-mono tabular-nums">
            <div className="px-2.5 py-1.5 rounded-lg bg-red-500/10 border border-red-500/25">
              <div className="text-[10px] font-sans font-medium text-red-600 dark:text-red-300">
                Inheren
              </div>
              <div className="text-sm font-bold text-red-600 dark:text-red-300">
                {metrics.highInherentCount}
              </div>
            </div>
            <span className="text-[var(--text-secondary)] text-xs">&rarr;</span>
            <div className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25">
              <div className="text-[10px] font-sans font-medium text-amber-700 dark:text-amber-300">
                Target
              </div>
              <div className="text-sm font-bold text-amber-700 dark:text-amber-300">
                {metrics.highResidualCount}
              </div>
            </div>
            <span className="text-[var(--text-secondary)] text-xs">&rarr;</span>
            <div className="px-2.5 py-1.5 rounded-lg bg-[var(--accent-emerald-bg)] border border-emerald-500/25">
              <div className="text-[10px] font-sans font-medium text-[var(--accent-emerald)]">
                Aktual
              </div>
              <div className="text-sm font-bold text-[var(--accent-emerald)]">
                {metrics.evaluatedActualCount > 0 ? metrics.highActualCount : '-'}
              </div>
            </div>
          </div>
        </div>

        <div className="ui-card p-4 flex items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
              <Flame className="w-4 h-4 text-orange-500 shrink-0" />
              <span className="truncate">Kejadian Risiko (Loss Event) &amp; Evaluasi</span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
              <span className="font-mono">{metrics.evaluatedActualCount}/{metrics.totalRisks}</span>{' '}
              risiko sudah dinilai skor Residual Aktualnya.
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-sm font-bold font-mono tabular-nums text-[var(--text-primary)]">
              {metrics.totalLossEvents} Insiden
            </div>
            <div className="text-[11px] font-mono tabular-nums font-medium text-orange-600 dark:text-orange-400">
              {formatRupiah(metrics.totalFinancialLoss)}
            </div>
          </div>
        </div>
      </div>

      {/* Heatmap 5x5 + Structured Floating Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 ui-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="font-semibold text-sm text-[var(--text-primary)]">
                Peta Risiko (Heatmap 5&times;5)
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Model aktif: <span className="font-medium text-[var(--text-primary)]">{activePresetLabel}</span> &middot; Klik sel untuk inspeksi detail.
              </p>
            </div>

            {/* Segmented Control */}
            <div className="inline-flex rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] p-0.5 print:hidden">
              {[
                { id: 'inherent', label: 'Inheren' },
                { id: 'residual', label: 'Target Residual' },
                { id: 'actual', label: `Aktual (${metrics.evaluatedActualCount})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setHeatmapMode(tab.id);
                    setSelectedCell(null);
                  }}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-all tabular-nums ${
                    heatmapMode === tab.id
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-stretch gap-2">
            <div className="flex items-center justify-center w-5 shrink-0">
              <span className="-rotate-90 whitespace-nowrap text-[10px] font-semibold tracking-widest text-[var(--text-secondary)] uppercase">
                Kemungkinan
              </span>
            </div>

            <div className="flex-1 overflow-x-auto">
              <div className="min-w-[420px]">
                {[5, 4, 3, 2, 1].map((prob) => {
                  const probScaleItem = settings.probabilityScale[prob - 1];
                  return (
                    <div key={prob} className="grid grid-cols-6 gap-1.5 mb-1.5">
                      <div className="flex flex-col items-end justify-center pr-2">
                        <span className="text-xs font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                          {prob}
                        </span>
                        <span
                          className="text-[10px] text-[var(--text-secondary)] truncate max-w-[80px] hidden sm:inline"
                          title={probScaleItem?.label}
                        >
                          {probScaleItem?.label}
                        </span>
                      </div>

                      {[1, 2, 3, 4, 5].map((impact) => {
                        const score = getMatrixScore(settings.matrix, prob, impact);
                        const level = getRiskLevel(
                          score,
                          settings.thresholds,
                          settings.levelLabels
                        );
                        const cellRisks = cellRiskMap.get(`${prob}-${impact}`) || [];
                        const isSelected =
                          selectedCell?.prob === prob && selectedCell?.impact === impact;

                        return (
                          <button
                            key={`${prob}-${impact}`}
                            type="button"
                            onClick={() => setSelectedCell({ prob, impact })}
                            className={`relative min-h-[66px] p-1.5 rounded-lg flex flex-col items-start justify-between transition-all border border-black/10 dark:border-white/10 ${
                              level.cellBg
                            } ${
                              isSelected
                                ? 'ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-surface)] scale-[1.02] z-10'
                                : ''
                            }`}
                          >
                            <span className="text-[11px] font-mono font-bold opacity-85 self-end tabular-nums">
                              {score}
                            </span>
                            <div className="flex flex-wrap gap-1 w-full">
                              {cellRisks.map((r) => (
                                <span
                                  key={r.id}
                                  className="px-1.5 py-0.5 rounded bg-zinc-900/90 text-white text-[10px] font-mono font-semibold shadow-xs whitespace-nowrap"
                                >
                                  {r.code}
                                </span>
                              ))}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}

                <div className="grid grid-cols-6 gap-1.5 mt-2">
                  <div />
                  {[1, 2, 3, 4, 5].map((impact) => {
                    const impScaleItem = settings.impactScale[impact - 1];
                    return (
                      <div key={impact} className="text-center">
                        <div className="text-xs font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                          {impact}
                        </div>
                        <div
                          className="text-[10px] text-[var(--text-secondary)] truncate"
                          title={impScaleItem?.label}
                        >
                          {impScaleItem?.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="text-center mt-2">
                  <span className="text-[10px] font-semibold tracking-widest text-[var(--text-secondary)] uppercase">
                    Dampak
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Legenda Dinamis */}
          <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-4 border-t border-[var(--border-subtle)] text-xs">
            <div className="flex flex-wrap items-center gap-3.5 text-[var(--text-secondary)] tabular-nums">
              <span className="font-medium text-[var(--text-primary)]">Legenda:</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" />
                {settings.levelLabels.low}{' '}
                <span className="font-mono text-[11px]">(1–{settings.thresholds.lowMax})</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-300" />
                {settings.levelLabels.medium}{' '}
                <span className="font-mono text-[11px]">
                  ({settings.thresholds.lowMax + 1}–{settings.thresholds.mediumMax})
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-orange-400" />
                {settings.levelLabels.high}{' '}
                <span className="font-mono text-[11px]">
                  ({settings.thresholds.mediumMax + 1}–{settings.thresholds.highMax})
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-red-500" />
                {settings.levelLabels.veryHigh}{' '}
                <span className="font-mono text-[11px]">(&ge;{settings.thresholds.highMax + 1})</span>
              </span>
            </div>
            {permissions.canAccessSettings && (
              <button
                type="button"
                onClick={onNavigateSettingsMatrix}
                className="text-[var(--accent-emerald)] hover:underline font-medium print:hidden"
              >
                Atur Parameter &rarr;
              </button>
            )}
          </div>
        </div>

        {/* Floating-style Structured Detail Card */}
        <div className="ui-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-sm text-[var(--text-primary)]">
              Detail Koordinat Risiko
            </h3>
            {selectedCell && (
              <button
                type="button"
                onClick={() => setSelectedCell(null)}
                className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                title="Tutup detail"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {selectedCell ? (
            (() => {
              const selScore = getMatrixScore(
                settings.matrix,
                selectedCell.prob,
                selectedCell.impact
              );
              const selLevel = getRiskLevel(selScore, settings.thresholds, settings.levelLabels);
              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--border-subtle)]">
                    <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                      K:{selectedCell.prob} ({settings.probabilityScale[selectedCell.prob - 1]?.label}) &middot; D:
                      {selectedCell.impact} ({settings.impactScale[selectedCell.impact - 1]?.label})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold border tabular-nums ${selLevel.badgeClass}`}
                    >
                      Skor {selScore} &bull; {selLevel.label}
                    </span>
                  </div>

                  {selectedCellRisks.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-[var(--text-secondary)]">
                      <Info className="w-7 h-7 mb-2 opacity-40" />
                      <p className="text-xs">
                        Tidak ada risiko (
                        {heatmapMode === 'inherent'
                          ? 'Inheren'
                          : heatmapMode === 'residual'
                          ? 'Target Residual'
                          : 'Residual Aktual'}
                        ) pada koordinat ini.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 overflow-y-auto max-h-[400px] pr-1">
                      {selectedCellRisks.map((r) => (
                        <div
                          key={r.id}
                          className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-lg space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] text-[11px] font-mono font-semibold whitespace-nowrap">
                              {r.code}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                              {r.category}
                            </span>
                          </div>

                          <p className="text-xs font-semibold text-[var(--text-primary)] leading-snug">
                            {r.statement}
                          </p>

                          {/* Key-Value Pairs */}
                          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5 text-[11px]">
                            <div className="flex justify-between gap-3">
                              <span className="text-[var(--text-secondary)] shrink-0">PIC</span>
                              <span className="font-medium text-[var(--text-primary)] text-right truncate">
                                {r.pic || '-'}
                              </span>
                            </div>
                            <div className="flex justify-between gap-3">
                              <span className="text-[var(--text-secondary)] shrink-0">Tenggat</span>
                              <span className="font-mono tabular-nums text-[var(--text-primary)]">
                                {r.deadline || '-'}
                              </span>
                            </div>
                            <div className="flex justify-between gap-3">
                              <span className="text-[var(--text-secondary)] shrink-0">Status RTP</span>
                              <span className="font-medium text-[var(--accent-emerald)]">
                                {r.rtpStatus}
                              </span>
                            </div>
                            <div className="pt-1 text-[var(--text-secondary)] leading-relaxed">
                              <span className="font-medium text-[var(--text-primary)]">RTP:</span>{' '}
                              {r.rtp || '-'}
                            </div>
                          </div>

                          {permissions.canEditRisk(r) && (
                            <button
                              type="button"
                              onClick={() => onEditRisk(r)}
                              className="w-full mt-1 py-1.5 text-xs font-medium ui-btn-primary"
                            >
                              Buka &amp; Edit Risiko &rsaquo;
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              );
            })()
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 text-[var(--text-secondary)]">
              <LayoutDashboard className="w-9 h-9 mb-2.5 opacity-30" />
              <p className="text-xs leading-relaxed max-w-[220px]">
                Klik salah satu sel pada matriks 5&times;5 untuk menampilkan kartu detail risiko di
                posisi tersebut.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Sebaran Risiko per Kategori */}
      <div className="ui-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Tags className="w-4 h-4 text-[var(--accent-emerald)]" />
            <h3 className="font-semibold text-[var(--text-primary)] text-sm">
              Sebaran Risiko per Kategori
            </h3>
          </div>
          <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
            {settings.categories.length} kategori aktif
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {metrics.categoryCounts.map((cat) => {
            const pct = Math.round((cat.count / maxCategoryCount) * 100);
            return (
              <div
                key={cat.name}
                className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="text-xs font-medium text-[var(--text-secondary)] truncate"
                    title={cat.name}
                  >
                    {cat.name}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-primary)] text-[10px] font-mono font-semibold shrink-0 border border-[var(--border-subtle)]">
                    {cat.code}
                  </span>
                </div>
                <div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
                      {cat.count}
                    </span>
                    <span className="text-[10px] text-[var(--text-secondary)]">risiko</span>
                  </div>
                  <div className="w-full h-1 rounded-full bg-[var(--bg-subtle)] mt-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent-emerald)] transition-all duration-300"
                      style={{ width: `${cat.count === 0 ? 0 : Math.max(12, pct)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
