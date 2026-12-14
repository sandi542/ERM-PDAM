import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { getRiskLevel } from '../../../utils/riskHelpers';

export default function MatrixTab({
  settings,
  onSelectPreset,
  onMatrixCellChange,
  onThresholdChange,
  onLevelLabelChange,
  onRiskAppetiteChange,
}) {
  const hasInvalidThresholds =
    settings.thresholds.lowMax >= settings.thresholds.mediumMax ||
    settings.thresholds.mediumMax >= settings.thresholds.highMax;

  return (
    <div className="ui-card p-6 space-y-6">
      <div>
        <h3 className="font-semibold text-[var(--text-primary)] text-sm">
          Pengaturan Matriks 5&times;5, Batas Level &amp; Selera Risiko
        </h3>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Seluruh perubahan pada matriks dan batas level langsung memperbarui Heatmap dan Risk
          Register secara otomatis.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          {
            key: 'impact_weighted',
            title: 'Penitikberatan Dampak (BPKP/Kemenkeu)',
            desc: 'Asimetris 5×5 dengan bobot lebih berat pada sisi Dampak.',
          },
          {
            key: 'standard',
            title: 'Perkalian Standar (K × D)',
            desc: 'Simetris 1–25 (Kemungkinan dikali Dampak).',
          },
          {
            key: 'custom',
            title: 'Kustom Manual (25 Sel)',
            desc: 'Edit bebas angka skor pada tiap sel matriks di bawah ini.',
          },
        ].map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => onSelectPreset(p.key)}
            className={`p-3.5 rounded-xl border text-left transition-all ${
              settings.preset === p.key
                ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-bg)] ring-1 ring-[var(--accent-emerald)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <div className="font-semibold text-xs text-[var(--text-primary)]">{p.title}</div>
            <p className="text-[11px] text-[var(--text-secondary)] mt-1">{p.desc}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 overflow-x-auto">
          <div className="min-w-[380px]">
            <div className="grid grid-cols-6 gap-1.5 mb-1.5 text-center text-[11px] font-semibold text-[var(--text-secondary)]">
              <div className="flex items-center justify-end pr-2 font-mono">K \ D</div>
              {[1, 2, 3, 4, 5].map((imp) => (
                <div key={imp} className="font-mono">
                  D{imp}
                </div>
              ))}
            </div>
            {[5, 4, 3, 2, 1].map((prob) => {
              const pIdx = prob - 1;
              return (
                <div key={prob} className="grid grid-cols-6 gap-1.5 mb-1.5 items-center">
                  <div className="text-right pr-2 text-xs font-mono font-semibold text-[var(--text-secondary)]">
                    K{prob}
                  </div>
                  {[1, 2, 3, 4, 5].map((impact) => {
                    const iIdx = impact - 1;
                    const score = settings.matrix[pIdx][iIdx];
                    const lvl = getRiskLevel(
                      score,
                      settings.thresholds,
                      settings.levelLabels
                    );
                    return (
                      <input
                        key={`${prob}-${impact}`}
                        type="number"
                        min={1}
                        max={99}
                        value={score}
                        onChange={(e) => onMatrixCellChange(pIdx, iIdx, e.target.value)}
                        className={`w-full text-center font-mono font-bold text-sm py-2.5 rounded-lg border border-black/10 dark:border-white/10 outline-none focus:ring-2 focus:ring-[var(--text-primary)] tabular-nums ${lvl.cellBg}`}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* Panel Label & Batas Level + Risk Appetite */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4 space-y-4">
          <div>
            <h4 className="font-semibold text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-3">
              Label &amp; Batas Level Risiko
            </h4>
            {hasInvalidThresholds && (
              <div className="mb-3 p-2 rounded-lg bg-amber-500/12 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>Pastikan batas skor berurutan naik (Rendah &lt; Sedang &lt; Tinggi).</span>
              </div>
            )}
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 shrink-0" />
                <input
                  type="text"
                  value={settings.levelLabels.low}
                  onChange={(e) => onLevelLabelChange('low', e.target.value)}
                  className="flex-1 px-2 py-1 text-xs font-medium ui-input"
                />
                <span className="text-[11px] font-mono text-[var(--text-secondary)]">1–</span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={settings.thresholds.lowMax}
                  onChange={(e) => onThresholdChange('lowMax', e.target.value)}
                  className="w-14 px-1.5 py-1 text-center font-mono font-semibold tabular-nums ui-input"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-300 shrink-0" />
                <input
                  type="text"
                  value={settings.levelLabels.medium}
                  onChange={(e) => onLevelLabelChange('medium', e.target.value)}
                  className="flex-1 px-2 py-1 text-xs font-medium ui-input"
                />
                <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                  {settings.thresholds.lowMax + 1}–
                </span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={settings.thresholds.mediumMax}
                  onChange={(e) => onThresholdChange('mediumMax', e.target.value)}
                  className="w-14 px-1.5 py-1 text-center font-mono font-semibold tabular-nums ui-input"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-orange-400 shrink-0" />
                <input
                  type="text"
                  value={settings.levelLabels.high}
                  onChange={(e) => onLevelLabelChange('high', e.target.value)}
                  className="flex-1 px-2 py-1 text-xs font-medium ui-input"
                />
                <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                  {settings.thresholds.mediumMax + 1}–
                </span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={settings.thresholds.highMax}
                  onChange={(e) => onThresholdChange('highMax', e.target.value)}
                  className="w-14 px-1.5 py-1 text-center font-mono font-semibold tabular-nums ui-input"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-red-500 shrink-0" />
                <input
                  type="text"
                  value={settings.levelLabels.veryHigh}
                  onChange={(e) => onLevelLabelChange('veryHigh', e.target.value)}
                  className="flex-1 px-2 py-1 text-xs font-medium ui-input"
                />
                <span className="text-xs font-mono font-bold text-red-600 dark:text-red-400 px-1 tabular-nums">
                  &ge; {settings.thresholds.highMax + 1}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)]">
            <label className="block font-semibold text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-2">
              Selera Risiko (Risk Appetite)
            </label>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)]">
                Wajib Mitigasi jika skor &ge;
              </span>
              <input
                type="number"
                min={1}
                max={99}
                value={settings.riskAppetite}
                onChange={(e) => onRiskAppetiteChange(e.target.value)}
                className="w-16 px-2 py-1 text-center font-mono font-bold text-sm tabular-nums ui-input"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
