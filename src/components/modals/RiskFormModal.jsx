import React, { useState } from 'react';
import { X, RefreshCw, BookOpen } from 'lucide-react';
import { getMatrixScore, getRiskLevel } from '../../utils/riskHelpers';

export default function RiskFormModal({
  riskForm,
  editingRiskId,
  settings,
  profile,
  permissions,
  currentUser,
  onChangeForm,
  onGenerateNextCode,
  onSubmit,
  onClose,
}) {
  const [showScaleGuide, setShowScaleGuide] = useState(false);

  if (!riskForm) return null;

  const inhScore = getMatrixScore(
    settings.matrix,
    riskForm.inherentProb,
    riskForm.inherentImpact
  );
  const inhLvl = getRiskLevel(inhScore, settings.thresholds, settings.levelLabels);
  const needMit = inhScore >= Number(settings.riskAppetite);

  const resScore = getMatrixScore(
    settings.matrix,
    riskForm.residualProb,
    riskForm.residualImpact
  );
  const resLvl = getRiskLevel(resScore, settings.thresholds, settings.levelLabels);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto print:hidden">
      <div className="bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-canvas)]/70">
          <h3 className="font-semibold text-[var(--text-primary)] text-sm">
            {editingRiskId ? `Edit Risiko (${riskForm.code})` : 'Tambah Risiko Baru'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 overflow-y-auto space-y-6">
          {/* Tahap 1 */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-emerald)] border-b border-[var(--border-subtle)] pb-1.5">
              1. Identifikasi Risiko
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Kode Risiko
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    value={riskForm.code}
                    onChange={(e) => onChangeForm({ ...riskForm, code: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono font-semibold ui-input"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChangeForm((prev) => ({
                        ...prev,
                        code: onGenerateNextCode(prev.category, editingRiskId),
                      }))
                    }
                    title="Generate ulang kode sesuai kategori"
                    className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium ui-btn-secondary shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Auto</span>
                  </button>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Kategori Risiko
                </label>
                <select
                  value={riskForm.category}
                  onChange={(e) => {
                    const nextCategory = e.target.value;
                    onChangeForm((prev) => ({
                      ...prev,
                      category: nextCategory,
                      code: !editingRiskId ? onGenerateNextCode(nextCategory) : prev.code,
                    }));
                  }}
                  className="w-full px-3 py-2 text-xs ui-input"
                >
                  {settings.categories.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Sasaran / Tujuan Terkait
              </label>
              <input
                type="text"
                list="strategic-objectives-list"
                placeholder="Pilih dari daftar sasaran strategis atau ketik manual..."
                value={riskForm.objective}
                onChange={(e) => onChangeForm({ ...riskForm, objective: e.target.value })}
                className="w-full px-3 py-2 text-xs ui-input"
              />
              <datalist id="strategic-objectives-list">
                {(profile.strategicObjectives || []).map((obj, i) => (
                  <option key={i} value={obj} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Pernyataan Risiko <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={2}
                required
                value={riskForm.statement}
                onChange={(e) => onChangeForm({ ...riskForm, statement: e.target.value })}
                className="w-full px-3 py-2 text-xs ui-input"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Penyebab
                </label>
                <textarea
                  rows={2}
                  value={riskForm.cause}
                  onChange={(e) => onChangeForm({ ...riskForm, cause: e.target.value })}
                  className="w-full px-3 py-2 text-xs ui-input"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Dampak
                </label>
                <textarea
                  rows={2}
                  value={riskForm.impact}
                  onChange={(e) => onChangeForm({ ...riskForm, impact: e.target.value })}
                  className="w-full px-3 py-2 text-xs ui-input"
                />
              </div>
            </div>
          </div>

          {/* Tahap 2 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-1.5">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-emerald)]">
                2. Analisis Risiko Inheren (Sebelum Mitigasi Baru)
              </h4>
              <button
                type="button"
                onClick={() => setShowScaleGuide((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-emerald)] hover:underline"
              >
                <BookOpen className="w-3.5 h-3.5" />
                {showScaleGuide ? 'Tutup Panduan Skala' : 'Lihat Panduan Skala (1–5)'}
              </button>
            </div>

            {showScaleGuide && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[11px]">
                <div>
                  <div className="font-semibold text-[var(--text-primary)] mb-1">
                    Skala Kemungkinan
                  </div>
                  <ul className="space-y-1 text-[var(--text-secondary)]">
                    {settings.probabilityScale.map((p) => (
                      <li key={p.level}>
                        <strong className="text-[var(--text-primary)] font-mono">
                          {p.level}. {p.label}:
                        </strong>{' '}
                        {p.desc}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-[var(--text-primary)] mb-1">Skala Dampak</div>
                  <ul className="space-y-1 text-[var(--text-secondary)]">
                    {settings.impactScale.map((imp) => (
                      <li key={imp.level}>
                        <strong className="text-[var(--text-primary)] font-mono">
                          {imp.level}. {imp.label}:
                        </strong>{' '}
                        {imp.desc}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Kemungkinan Inheren (1–5)
                </label>
                <select
                  value={riskForm.inherentProb}
                  onChange={(e) =>
                    onChangeForm({ ...riskForm, inherentProb: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-xs ui-input"
                >
                  {settings.probabilityScale.map((p) => (
                    <option key={p.level} value={p.level}>
                      {p.level} - {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Dampak Inheren (1–5)
                </label>
                <select
                  value={riskForm.inherentImpact}
                  onChange={(e) =>
                    onChangeForm({ ...riskForm, inherentImpact: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-xs ui-input"
                >
                  {settings.impactScale.map((imp) => (
                    <option key={imp.level} value={imp.level}>
                      {imp.level} - {imp.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex flex-col items-center justify-center text-center">
                <span className="text-[10px] uppercase font-semibold text-[var(--text-secondary)]">
                  Skor &amp; Level Inheren
                </span>
                <span
                  className={`mt-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold border tabular-nums ${inhLvl.badgeClass}`}
                >
                  {inhScore} &bull; {inhLvl.label}
                </span>
                {needMit && (
                  <span className="text-[10px] font-semibold text-red-500 mt-0.5 font-mono">
                    Wajib Mitigasi (&ge;{settings.riskAppetite})
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Tahap 3 */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-emerald)] border-b border-[var(--border-subtle)] pb-1.5">
              3. Pengendalian Eksisting &amp; Rencana Mitigasi (RTP)
            </h4>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Pengendalian yang Sudah Ada (Existing Control)
              </label>
              <textarea
                rows={2}
                value={riskForm.existingControl}
                onChange={(e) => onChangeForm({ ...riskForm, existingControl: e.target.value })}
                className="w-full px-3 py-2 text-xs ui-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Rencana Tindak Pengendalian (RTP / Mitigasi Baru)
              </label>
              <textarea
                rows={2}
                value={riskForm.rtp}
                onChange={(e) => onChangeForm({ ...riskForm, rtp: e.target.value })}
                className="w-full px-3 py-2 text-xs ui-input"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Penanggung Jawab (PIC / Unit)
                </label>
                {permissions.isUnit && currentUser?.unit && currentUser.unit !== 'Semua Unit' ? (
                  <input
                    type="text"
                    disabled
                    value={riskForm.pic}
                    className="w-full px-3 py-2 text-xs ui-input"
                  />
                ) : (
                  <select
                    value={riskForm.pic}
                    onChange={(e) => onChangeForm({ ...riskForm, pic: e.target.value })}
                    className="w-full px-3 py-2 text-xs ui-input"
                  >
                    <option value="">-- Pilih Unit / PIC --</option>
                    {settings.units.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Target Tenggat Waktu
                </label>
                <input
                  type="date"
                  value={riskForm.deadline}
                  onChange={(e) => onChangeForm({ ...riskForm, deadline: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono ui-input"
                />
              </div>
            </div>
          </div>

          {/* Tahap 4 */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-emerald)] border-b border-[var(--border-subtle)] pb-1.5">
              4. Target Risiko Residual (Setelah Mitigasi)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Kemungkinan Residual (1–5)
                </label>
                <select
                  value={riskForm.residualProb}
                  onChange={(e) =>
                    onChangeForm({ ...riskForm, residualProb: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-xs ui-input"
                >
                  {settings.probabilityScale.map((p) => (
                    <option key={p.level} value={p.level}>
                      {p.level} - {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Dampak Residual (1–5)
                </label>
                <select
                  value={riskForm.residualImpact}
                  onChange={(e) =>
                    onChangeForm({ ...riskForm, residualImpact: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-xs ui-input"
                >
                  {settings.impactScale.map((imp) => (
                    <option key={imp.level} value={imp.level}>
                      {imp.level} - {imp.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex flex-col items-center justify-center text-center">
                <span className="text-[10px] uppercase font-semibold text-[var(--text-secondary)]">
                  Skor &amp; Level Residual
                </span>
                <span
                  className={`mt-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold border tabular-nums ${resLvl.badgeClass}`}
                >
                  {resScore} &bull; {resLvl.label}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium ui-btn-secondary"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-medium ui-btn-primary shadow-xs"
            >
              {editingRiskId ? 'Simpan Perubahan' : 'Simpan Risiko'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
