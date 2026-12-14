import React, { useState } from 'react';
import { Flame, X, Plus, Trash2 } from 'lucide-react';
import { getMatrixScore, formatRupiah } from '../../utils/riskHelpers';

const createEmptyLossEvent = () => ({
  date: new Date().toISOString().slice(0, 10),
  description: '',
  financialLoss: '',
  nonFinancialImpact: '',
  actionTaken: '',
});

export default function LossEventModal({
  risk,
  settings,
  canEdit,
  onUpdateActualResidual,
  onAddLossEvent,
  onDeleteLossEvent,
  onClose,
}) {
  const [newLossEvent, setNewLossEvent] = useState(createEmptyLossEvent);

  if (!risk) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const ok = onAddLossEvent(risk.id, risk.code, newLossEvent);
    if (ok) {
      setNewLossEvent(createEmptyLossEvent());
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto print:hidden">
      <div className="bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-canvas)]/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-orange-500/12 text-orange-600 dark:text-orange-400">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-[var(--text-primary)] text-sm">
                Kejadian Risiko (Loss Event) &amp; Evaluasi Residual Aktual
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                <span className="font-mono font-semibold text-[var(--text-primary)]">
                  {risk.code}
                </span>{' '}
                &bull; {risk.statement}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Bagian 1 */}
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-emerald)]">
                  1. Evaluasi Skor Residual Aktual (Pasca Mitigasi)
                </h4>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Bandingkan realisasi aktual terhadap Risiko Inheren dan Target Residual.
                </p>
              </div>
              {risk.actualResidualProb && risk.actualResidualImpact && canEdit && (
                <button
                  type="button"
                  onClick={() => onUpdateActualResidual(risk.id, null, null)}
                  className="text-[11px] font-medium text-red-500 hover:underline"
                >
                  Reset Nilai Aktual
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  Kemungkinan Aktual (1–5)
                </label>
                <select
                  disabled={!canEdit}
                  value={risk.actualResidualProb || ''}
                  onChange={(e) => {
                    const nextProb = e.target.value;
                    if (!nextProb) {
                      onUpdateActualResidual(risk.id, null, null);
                    } else {
                      onUpdateActualResidual(
                        risk.id,
                        nextProb,
                        risk.actualResidualImpact || risk.residualImpact
                      );
                    }
                  }}
                  className="w-full px-3 py-2 text-xs ui-input"
                >
                  <option value="">-- Belum Dinilai --</option>
                  {settings.probabilityScale.map((p) => (
                    <option key={p.level} value={p.level}>
                      {p.level} - {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  Dampak Aktual (1–5)
                </label>
                <select
                  disabled={!canEdit}
                  value={risk.actualResidualImpact || ''}
                  onChange={(e) => {
                    const nextImpact = e.target.value;
                    if (!nextImpact) {
                      onUpdateActualResidual(risk.id, null, null);
                    } else {
                      onUpdateActualResidual(
                        risk.id,
                        risk.actualResidualProb || risk.residualProb,
                        nextImpact
                      );
                    }
                  }}
                  className="w-full px-3 py-2 text-xs ui-input"
                >
                  <option value="">-- Belum Dinilai --</option>
                  {settings.impactScale.map((imp) => (
                    <option key={imp.level} value={imp.level}>
                      {imp.level} - {imp.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-center">
                <div className="text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                  Inheren &rarr; Target &rarr; Aktual
                </div>
                <div className="text-sm font-mono font-bold tabular-nums mt-1">
                  <span className="text-red-500">
                    {getMatrixScore(settings.matrix, risk.inherentProb, risk.inherentImpact)}
                  </span>{' '}
                  <span className="text-[var(--text-secondary)]">&rarr;</span>{' '}
                  <span className="text-amber-500">
                    {getMatrixScore(settings.matrix, risk.residualProb, risk.residualImpact)}
                  </span>{' '}
                  <span className="text-[var(--text-secondary)]">&rarr;</span>{' '}
                  <span className="text-[var(--accent-emerald)]">
                    {risk.actualResidualProb && risk.actualResidualImpact
                      ? getMatrixScore(
                          settings.matrix,
                          risk.actualResidualProb,
                          risk.actualResidualImpact
                        )
                      : '-'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Bagian 2 */}
          {canEdit && (
            <form
              onSubmit={handleSubmit}
              className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 space-y-3"
            >
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                2. Catat Insiden / Kejadian Risiko Baru (Loss Event)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Tanggal Kejadian
                  </label>
                  <input
                    type="date"
                    required
                    value={newLossEvent.date}
                    onChange={(e) => setNewLossEvent({ ...newLossEvent, date: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs font-mono ui-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Estimasi Kerugian Finansial (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={newLossEvent.financialLoss}
                    onChange={(e) =>
                      setNewLossEvent({ ...newLossEvent, financialLoss: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs font-mono tabular-nums ui-input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  Kronologi / Uraian Kejadian <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Jelaskan insiden yang benar-benar terjadi..."
                  value={newLossEvent.description}
                  onChange={(e) =>
                    setNewLossEvent({ ...newLossEvent, description: e.target.value })
                  }
                  className="w-full px-3 py-1.5 text-xs ui-input"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Dampak Non-Finansial (Layanan/Reputasi)
                  </label>
                  <input
                    type="text"
                    placeholder="Misal: Gangguan aliran 6 jam, 20 keluhan"
                    value={newLossEvent.nonFinancialImpact}
                    onChange={(e) =>
                      setNewLossEvent({ ...newLossEvent, nonFinancialImpact: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs ui-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Penanganan Darurat / Tindak Lanjut
                  </label>
                  <input
                    type="text"
                    placeholder="Langkah perbaikan langsung yang dilakukan"
                    value={newLossEvent.actionTaken}
                    onChange={(e) =>
                      setNewLossEvent({ ...newLossEvent, actionTaken: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs ui-input"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-medium hover:bg-orange-700 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Simpan Catatan Kejadian
                </button>
              </div>
            </form>
          )}

          {/* Bagian 3 */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] tabular-nums">
              Riwayat Kejadian Tercatat ({risk.lossEvents?.length || 0})
            </h4>
            {(risk.lossEvents || []).length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)] italic py-4 text-center border border-dashed border-[var(--border-subtle)] rounded-xl">
                Belum ada insiden/kejadian risiko yang tercatat untuk risiko ini.
              </p>
            ) : (
              <div className="space-y-2">
                {(risk.lossEvents || []).map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[var(--primary)] text-[var(--primary-foreground)] text-[10px] font-mono font-semibold tabular-nums">
                          {ev.date}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-orange-500/15 text-orange-700 dark:text-orange-300 text-[10px] font-mono font-semibold tabular-nums">
                          Kerugian: {formatRupiah(ev.financialLoss)}
                        </span>
                      </div>
                      <p className="font-semibold text-[var(--text-primary)]">{ev.description}</p>
                      {ev.nonFinancialImpact && (
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          <strong className="text-[var(--text-primary)] font-medium">
                            Dampak Non-Finansial:
                          </strong>{' '}
                          {ev.nonFinancialImpact}
                        </p>
                      )}
                      {ev.actionTaken && (
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          <strong className="text-[var(--text-primary)] font-medium">
                            Penanganan:
                          </strong>{' '}
                          {ev.actionTaken}
                        </p>
                      )}
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onDeleteLossEvent(risk.id, ev.id)}
                        className="p-1.5 text-[var(--text-secondary)] hover:text-red-500 rounded hover:bg-red-500/10 shrink-0"
                        title="Hapus kejadian"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium ui-btn-primary"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
