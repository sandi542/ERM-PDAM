import React, { useMemo, useRef, useState } from 'react';
import {
  FileSpreadsheet,
  X,
  UserCheck,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import { downloadBulkRiskTemplateCsv, parseBulkRiskRows } from '../../utils/bulkImport';
import { getMatrixScore, getRiskLevel } from '../../utils/riskHelpers';

export default function BulkImportModal({
  profile,
  settings,
  risks,
  permissions,
  currentUser,
  onSaveBulkRisks,
  onToast,
  onClose,
}) {
  const [bulkRawText, setBulkRawText] = useState('');
  const [bulkHasHeader, setBulkHasHeader] = useState(true);
  const [bulkExcludedIdx, setBulkExcludedIdx] = useState([]);
  const bulkFileInputRef = useRef(null);

  const handleBulkFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = String(evt.target?.result || '');
      setBulkRawText(content);
      setBulkExcludedIdx([]);
      onToast(`File "${file.name}" berhasil dimuat ke pratinjau.`);
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const bulkParsedRows = useMemo(
    () =>
      parseBulkRiskRows({
        rawText: bulkRawText,
        hasHeader: bulkHasHeader,
        settings,
        profile,
        existingRisks: risks,
        isUnitRole: permissions.isUnit,
        currentUser,
      }),
    [bulkRawText, bulkHasHeader, settings, profile, risks, permissions.isUnit, currentUser]
  );

  const activeBulkRows = useMemo(
    () => bulkParsedRows.filter((r) => !bulkExcludedIdx.includes(r.rowIdx)),
    [bulkParsedRows, bulkExcludedIdx]
  );

  const validBulkCount = useMemo(
    () => activeBulkRows.filter((r) => r.valid).length,
    [activeBulkRows]
  );

  const handleConfirm = () => {
    const toInsert = activeBulkRows
      .filter((r) => r.valid)
      .map((r, i) => ({
        ...r.data,
        id: `rsk-bulk-${Date.now()}-${i}`,
      }));

    if (toInsert.length === 0) {
      onToast('Tidak ada baris risiko valid untuk disimpan.', 'error');
      return;
    }
    onSaveBulkRisks(toInsert);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto print:hidden">
      <input
        type="file"
        accept=".csv,.tsv,.txt"
        ref={bulkFileInputRef}
        onChange={handleBulkFileUpload}
        className="hidden"
      />
      <div className="bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-canvas)]/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[var(--accent-emerald-bg)] text-[var(--accent-emerald)]">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-[var(--text-primary)] text-sm">
                Input Massal Risk Register (Bulk Import)
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Unggah file CSV dari template atau langsung Copy-Paste baris tabel dari Microsoft
                Excel.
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

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {permissions.isUnit && currentUser?.unit && currentUser.unit !== 'Semua Unit' && (
            <div className="p-3 rounded-xl bg-[var(--accent-emerald-bg)] border border-emerald-500/30 text-xs text-[var(--text-primary)] flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />
              <span>
                Anda login sebagai <strong>Unit Kerja ({currentUser.unit})</strong>. Seluruh risiko
                hasil input massal otomatis ditetapkan ke PIC <strong>{currentUser.unit}</strong>.
              </span>
            </div>
          )}

          {/* Opsi 1: Template & Upload CSV */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[var(--bg-canvas)]/70 border border-[var(--border-subtle)]">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                Opsi 1: Gunakan File Template (.csv)
              </div>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Unduh template berisi 14 kolom standar + 2 contoh baris, isi di Excel, lalu unggah
                kembali.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  downloadBulkRiskTemplateCsv(profile, settings);
                  onToast('Template CSV berhasil diunduh.');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium ui-btn-secondary"
              >
                <Download className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
                Unduh Template CSV
              </button>
              <button
                type="button"
                onClick={() => bulkFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium ui-btn-primary shadow-xs"
              >
                <Upload className="w-3.5 h-3.5" />
                Unggah File CSV
              </button>
            </div>
          </div>

          {/* Opsi 2: Paste dari Excel */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[var(--text-primary)]">
                Opsi 2: Copy-Paste Langsung dari Excel / Spreadsheet
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={bulkHasHeader}
                  onChange={(e) => setBulkHasHeader(e.target.checked)}
                  className="rounded accent-[var(--accent-emerald)]"
                />
                <span>Abaikan baris pertama (Header)</span>
              </label>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Urutan kolom: <strong className="text-[var(--text-primary)]">Kode (opsional)</strong> |{' '}
              <strong className="text-[var(--text-primary)]">Kategori</strong> |{' '}
              <strong className="text-[var(--text-primary)]">Sasaran</strong> |{' '}
              <strong className="text-[var(--text-primary)]">Pernyataan Risiko*</strong> | Penyebab |
              Dampak | K Inheren (1-5) | D Inheren (1-5) | Pengendalian Eksisting | RTP | PIC |
              Tenggat | K Residual | D Residual.
            </p>
            <textarea
              rows={5}
              placeholder="Blok baris di Excel lalu tekan Ctrl+V di sini..."
              value={bulkRawText}
              onChange={(e) => {
                setBulkRawText(e.target.value);
                setBulkExcludedIdx([]);
              }}
              className="w-full px-3.5 py-2.5 text-xs font-mono ui-input"
            />
          </div>

          {/* Tabel Pratinjau */}
          {activeBulkRows.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-[var(--text-primary)] uppercase tracking-wider tabular-nums">
                  Pratinjau Data ({activeBulkRows.length} Baris)
                </h4>
                <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
                    {validBulkCount} Valid
                  </span>
                  {activeBulkRows.length - validBulkCount > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-700 dark:text-red-300 font-semibold">
                      {activeBulkRows.length - validBulkCount} Tidak Valid
                    </span>
                  )}
                </div>
              </div>

              <div className="border border-[var(--border-subtle)] rounded-xl overflow-hidden">
                <div className="overflow-x-auto max-h-[260px]">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[var(--bg-canvas)] text-[var(--text-secondary)] text-[11px] uppercase sticky top-0 z-10 border-b border-[var(--border-subtle)]">
                      <tr>
                        <th className="py-2 px-2.5 w-24">Kode</th>
                        <th className="py-2 px-2.5 w-28">Kategori</th>
                        <th className="py-2 px-2.5 min-w-[220px]">Pernyataan Risiko</th>
                        <th className="py-2 px-2.5 text-center w-24">Inheren</th>
                        <th className="py-2 px-2.5 min-w-[160px]">RTP &amp; PIC</th>
                        <th className="py-2 px-2.5 text-center w-24">Residual</th>
                        <th className="py-2 px-2.5 w-32">Status</th>
                        <th className="py-2 px-2.5 w-10 text-center">Hapus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {activeBulkRows.map((row) => {
                        const r = row.data;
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
                        const inhLvl = getRiskLevel(
                          inhScore,
                          settings.thresholds,
                          settings.levelLabels
                        );
                        const resLvl = getRiskLevel(
                          resScore,
                          settings.thresholds,
                          settings.levelLabels
                        );

                        return (
                          <tr
                            key={row.rowIdx}
                            className={row.valid ? 'bg-[var(--bg-surface)]' : 'bg-red-500/8'}
                          >
                            <td className="py-2 px-2.5 align-top">
                              <span className="inline-block px-1.5 py-0.5 rounded bg-[var(--primary)] text-[var(--primary-foreground)] text-[10px] font-mono font-semibold whitespace-nowrap">
                                {r.code}
                              </span>
                            </td>
                            <td className="py-2 px-2.5 align-top text-[var(--text-primary)] font-medium">
                              {r.category}
                            </td>
                            <td className="py-2 px-2.5 align-top">
                              <div className="font-semibold text-[var(--text-primary)]">
                                {r.statement || (
                                  <span className="text-red-500 italic">(Kosong)</span>
                                )}
                              </div>
                              {r.objective && (
                                <div className="text-[10px] text-[var(--text-secondary)] mt-0.5 truncate max-w-[260px]">
                                  Sasaran: {r.objective}
                                </div>
                              )}
                            </td>
                            <td className="py-2 px-2.5 align-top text-center">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border tabular-nums ${inhLvl.badgeClass}`}
                              >
                                {inhScore} ({r.inherentProb}&times;{r.inherentImpact})
                              </span>
                            </td>
                            <td className="py-2 px-2.5 align-top">
                              <div className="text-[11px] text-[var(--text-primary)] line-clamp-2">
                                {r.rtp || '-'}
                              </div>
                              <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">
                                PIC: {r.pic || '-'}
                              </div>
                            </td>
                            <td className="py-2 px-2.5 align-top text-center">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border tabular-nums ${resLvl.badgeClass}`}
                              >
                                {resScore} ({r.residualProb}&times;{r.residualImpact})
                              </span>
                            </td>
                            <td className="py-2 px-2.5 align-top">
                              {row.valid ? (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--accent-emerald)]">
                                    <CheckCircle2 className="w-3 h-3" /> Siap Simpan
                                  </span>
                                  {row.warnings.map((w, wi) => (
                                    <div key={wi} className="text-[10px] text-amber-600 dark:text-amber-300">
                                      {w}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-red-600 dark:text-red-400">
                                  <AlertTriangle className="w-3 h-3 shrink-0" />
                                  {row.errors.join(', ')}
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-2.5 align-top text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  setBulkExcludedIdx((prev) => [...prev, row.rowIdx])
                                }
                                title="Hapus baris dari pratinjau"
                                className="p-1 text-[var(--text-secondary)] hover:text-red-500 rounded hover:bg-red-500/10"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 flex items-center justify-between gap-3">
          <span className="text-xs text-[var(--text-secondary)] tabular-nums">
            {validBulkCount > 0
              ? `${validBulkCount} risiko valid siap ditambahkan ke Risk Register.`
              : 'Unggah file CSV atau tempel data dari Excel untuk melihat pratinjau.'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium ui-btn-secondary"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={validBulkCount === 0}
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium ui-btn-primary disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
            >
              <CheckCircle2 className="w-4 h-4" />
              Simpan {validBulkCount} Risiko Valid
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
