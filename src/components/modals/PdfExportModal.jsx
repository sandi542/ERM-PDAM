import React from 'react';
import { Printer, X, FileSpreadsheet, FileText, Calendar } from 'lucide-react';

export default function PdfExportModal({
  pdfType,
  onChangePdfType,
  pdfOptions,
  onChangePdfOptions,
  onFrequencyChange,
  onSubmit,
  onClose,
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto print:hidden">
      <div className="bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-canvas)]/70">
          <div className="flex items-center gap-2.5">
            <Printer className="w-4 h-4 text-[var(--accent-emerald)]" />
            <div>
              <h3 className="font-semibold text-[var(--text-primary)] text-sm">
                Ekspor &amp; Cetak PDF
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Pilih format dokumen yang ingin dicetak atau disimpan sebagai PDF.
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

        <form onSubmit={onSubmit} className="p-6 overflow-y-auto space-y-5">
          {/* Pilihan 2 Format PDF */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onChangePdfType('register_table')}
              className={`p-4 rounded-xl border text-left transition-all ${
                pdfType === 'register_table'
                  ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-bg)] ring-1 ring-[var(--accent-emerald)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-xs text-[var(--text-primary)]">
                <FileSpreadsheet className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />
                <span>1. PDF Tabel Risk Register</span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                Format <strong className="text-[var(--text-primary)]">A4 Landscape</strong> berisi
                tabel lengkap seluruh risiko, mitigasi, skor inheren/residual, dan stempel waktu.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onChangePdfType('periodic_report')}
              className={`p-4 rounded-xl border text-left transition-all ${
                pdfType === 'periodic_report'
                  ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-bg)] ring-1 ring-[var(--accent-emerald)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-xs text-[var(--text-primary)]">
                <FileText className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />
                <span>2. PDF Laporan Berkala (Report)</span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                Format <strong className="text-[var(--text-primary)]">A4 Portrait</strong> siap
                lapor (Mingguan / Bulanan / Triwulanan / Tahunan) dengan Heatmap &amp; Checklist.
              </p>
            </button>
          </div>

          {pdfType === 'periodic_report' && (
            <div className="space-y-4 p-4 rounded-xl bg-[var(--bg-canvas)]/70 border border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-emerald)]">
                <Calendar className="w-3.5 h-3.5" />
                <span>Konfigurasi Laporan Berkala</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Jenis Laporan
                  </label>
                  <select
                    value={pdfOptions.reportFrequency}
                    onChange={(e) => onFrequencyChange(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-medium ui-input"
                  >
                    <option value="Mingguan">Laporan Mingguan</option>
                    <option value="Bulanan">Laporan Bulanan</option>
                    <option value="Triwulanan">Laporan Triwulanan</option>
                    <option value="Semesteran">Laporan Semesteran</option>
                    <option value="Tahunan">Laporan Tahunan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Keterangan Periode
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Misal: Triwulan IV Tahun 2026"
                    value={pdfOptions.reportPeriodLabel}
                    onChange={(e) =>
                      onChangePdfOptions({ ...pdfOptions, reportPeriodLabel: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs ui-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    No. Laporan (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Misal: LAP-MR/04/2026"
                    value={pdfOptions.reportNumber}
                    onChange={(e) =>
                      onChangePdfOptions({ ...pdfOptions, reportNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs font-mono ui-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  Narasi Ringkasan Eksekutif
                </label>
                <textarea
                  rows={3}
                  value={pdfOptions.executiveSummary}
                  onChange={(e) =>
                    onChangePdfOptions({ ...pdfOptions, executiveSummary: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs ui-input"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                  Bagian yang Disertakan dalam Laporan
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--text-primary)]">
                  {[
                    { key: 'includeHeatmap', label: 'Peta Risiko (Inheren vs. Residual)' },
                    { key: 'includePriorityRisks', label: 'Daftar Risiko Prioritas & Progres RTP' },
                    { key: 'includeChecklist', label: 'Ringkasan Checklist Infrastruktur' },
                    { key: 'includeReviewNotes', label: 'Sertakan Catatan Reviu Pengawas' },
                  ].map((opt) => (
                    <label key={opt.key} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pdfOptions[opt.key]}
                        onChange={(e) =>
                          onChangePdfOptions({ ...pdfOptions, [opt.key]: e.target.checked })
                        }
                        className="rounded accent-[var(--accent-emerald)]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Opsi Umum */}
          <div className="space-y-3 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40">
            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-primary)]">
              {pdfType === 'register_table' && (
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={pdfOptions.includeReviewNotes}
                    onChange={(e) =>
                      onChangePdfOptions({ ...pdfOptions, includeReviewNotes: e.target.checked })
                    }
                    className="rounded accent-[var(--accent-emerald)]"
                  />
                  <span>Sertakan Kolom Catatan Reviu</span>
                </label>
              )}
              <label className="flex items-center gap-2 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={pdfOptions.includeSignature}
                  onChange={(e) =>
                    onChangePdfOptions({ ...pdfOptions, includeSignature: e.target.checked })
                  }
                  className="rounded accent-[var(--accent-emerald)]"
                />
                <span>Sertakan Blok Tanda Tangan / Pengesahan</span>
              </label>
            </div>

            {pdfOptions.includeSignature && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Nama Penyusun (Kiri)
                  </label>
                  <input
                    type="text"
                    value={pdfOptions.preparedBy}
                    onChange={(e) =>
                      onChangePdfOptions({ ...pdfOptions, preparedBy: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs ui-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Nama Mengetahui / Pimpinan (Kanan)
                  </label>
                  <input
                    type="text"
                    value={pdfOptions.approvedBy}
                    onChange={(e) =>
                      onChangePdfOptions({ ...pdfOptions, approvedBy: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs ui-input"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium ui-btn-secondary"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium ui-btn-primary shadow-xs"
            >
              <Printer className="w-4 h-4" />
              Pratinjau &amp; Cetak PDF
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
