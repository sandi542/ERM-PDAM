import React, { useMemo } from 'react';
import { ArrowLeft, Printer, AlertTriangle } from 'lucide-react';
import {
  getMatrixScore,
  getRiskLevel,
  formatRupiah,
  groupRisksByCell,
} from '../../utils/riskHelpers';

export default function PrintPreview({
  printPreviewData,
  profile,
  settings,
  checklists,
  risks,
  metrics,
  activePresetLabel,
  isSavingPdf,
  onClose,
  onChangeOptions,
  onExecutePdfExport,
}) {
  const isTableMode = printPreviewData.type === 'register_table';
  const opts = printPreviewData.options;

  const priorityRisks = useMemo(
    () =>
      risks.filter(
        (r) =>
          getMatrixScore(settings.matrix, r.inherentProb, r.inherentImpact) >=
          Number(settings.riskAppetite)
      ),
    [risks, settings.matrix, settings.riskAppetite]
  );

  const inherentCellMap = useMemo(() => groupRisksByCell(risks, 'inherent'), [risks]);
  const residualCellMap = useMemo(() => groupRisksByCell(risks, 'residual'), [risks]);

  const renderMiniHeatmap = (modeTitle, cellMap) => (
    <div className="border border-slate-300 rounded-lg p-3 bg-white break-inside-avoid">
      <div className="text-xs font-bold text-slate-900 mb-2 text-center uppercase tracking-wide">
        {modeTitle}
      </div>
      <div className="grid grid-cols-6 gap-1 text-[9px]">
        <div className="text-right pr-1 font-bold text-slate-500 self-center">K\D</div>
        {[1, 2, 3, 4, 5].map((imp) => (
          <div key={imp} className="text-center font-bold text-slate-600">
            D{imp}
          </div>
        ))}
        {[5, 4, 3, 2, 1].map((prob) => (
          <React.Fragment key={prob}>
            <div className="text-right pr-1 font-bold text-slate-600 self-center">K{prob}</div>
            {[1, 2, 3, 4, 5].map((imp) => {
              const sc = getMatrixScore(settings.matrix, prob, imp);
              const lvl = getRiskLevel(sc, settings.thresholds, settings.levelLabels);
              const cellItems = cellMap.get(`${prob}-${imp}`) || [];
              return (
                <div
                  key={`${prob}-${imp}`}
                  className={`min-h-[36px] p-1 rounded flex flex-col justify-between border border-black/10 ${lvl.cellBg}`}
                >
                  <span className="text-[8px] font-bold self-end opacity-85">{sc}</span>
                  <div className="flex flex-wrap gap-0.5">
                    {cellItems.map((r) => (
                      <span
                        key={r.id}
                        className="px-1 rounded bg-slate-900/90 text-white text-[7px] font-bold whitespace-nowrap"
                      >
                        {r.code}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );

  const hasNativeElectronPdf =
    typeof window !== 'undefined' && typeof window.electronAPI?.savePdf === 'function';

  return (
    <div className="min-h-screen bg-slate-200 print:bg-white text-slate-900 font-sans">
      <style>{`
        @media print {
          @page {
            size: ${isTableMode ? 'A4 landscape' : 'A4 portrait'};
            margin: 12mm;
          }
          body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            background: #ffffff !important;
          }
        }
      `}</style>

      {/* Bilah Aksi Pratinjau (Otomatis Hilang Saat Dicetak) */}
      <div className="sticky top-0 z-40 bg-slate-900 text-white px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md print:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Aplikasi
          </button>
          <div className="hidden sm:block">
            <div className="text-xs font-bold">
              Pratinjau Cetak:{' '}
              {isTableMode
                ? 'Tabel Risk Register (A4 Landscape)'
                : `Laporan ${opts.reportFrequency} Manajemen Risiko (A4 Portrait)`}
            </div>
            <div className="text-[11px] text-slate-400">
              Waktu cetak terekam: {printPreviewData.printedAt}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onChangeOptions}
            className="px-3 py-1.5 rounded-lg border border-slate-600 text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            Ubah Opsi
          </button>
          <button
            disabled={isSavingPdf}
            onClick={onExecutePdfExport}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-bold shadow-sm transition-colors"
          >
            <Printer className="w-4 h-4" />
            {isSavingPdf
              ? 'Menyimpan PDF...'
              : hasNativeElectronPdf
              ? 'Simpan PDF'
              : 'Cetak / Simpan PDF'}
          </button>
        </div>
      </div>

      {typeof navigator !== 'undefined' &&
        navigator.userAgent.toLowerCase().includes('electron') &&
        !hasNativeElectronPdf && (
          <div className="max-w-4xl mx-auto mt-4 px-4 print:hidden">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Mode Desktop Electron terdeteksi. Perbarui file <code>electron/main.cjs</code> dan
                tambahkan <code>electron/preload.cjs</code> di proyek VS Code Anda agar tombol{' '}
                <strong>Simpan PDF</strong> langsung menyimpan file PDF tanpa pesan{' '}
                <em>&quot;This app doesn&apos;t support print preview&quot;</em>.
              </span>
            </div>
          </div>
        )}

      {/* Lembar Dokumen Siap Cetak */}
      <div
        className={`mx-auto my-6 print:my-0 bg-white shadow-xl print:shadow-none p-6 sm:p-8 print:p-0 ${
          isTableMode ? 'max-w-[1200px]' : 'max-w-[820px]'
        }`}
      >
        {isTableMode ? (
          <div className="space-y-4">
            {/* Kop Dokumen */}
            <div className="border-b-2 border-slate-900 pb-3 flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-700">
                  Kertas Kerja Manajemen Risiko
                </p>
                <h1 className="text-lg font-extrabold text-slate-900 uppercase mt-0.5">
                  Daftar Risiko (Risk Register) &mdash; {profile.entityName}
                </h1>
                <p className="text-xs text-slate-600 mt-0.5">
                  Periode Evaluasi: <strong>{profile.period}</strong> &bull; Penanggung Jawab:{' '}
                  <strong>{profile.picName || '-'}</strong> &bull; Model Matriks:{' '}
                  <strong>{activePresetLabel}</strong> &bull; Selera Risiko:{' '}
                  <strong>&ge; {settings.riskAppetite}</strong>
                </p>
              </div>
              <div className="text-right text-[10px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <div>
                  <strong>Dicetak pada:</strong> {printPreviewData.printedAt}
                </div>
                <div>
                  <strong>Dicetak oleh:</strong> {printPreviewData.printedBy} (
                  {printPreviewData.printedRole})
                </div>
                <div>
                  <strong>Total Risiko:</strong> {risks.length} ({metrics.aboveAppetite} Wajib
                  Mitigasi)
                </div>
              </div>
            </div>

            {/* Tabel Risk Register Lengkap */}
            <table className="w-full border-collapse text-[10px] leading-snug">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="border border-slate-700 px-2 py-2 text-center w-16">Kode</th>
                  <th className="border border-slate-700 px-2 py-2 text-left w-48">
                    Sasaran &amp; Pernyataan Risiko
                  </th>
                  <th className="border border-slate-700 px-2 py-2 text-left w-44">
                    Penyebab &amp; Dampak
                  </th>
                  <th className="border border-slate-700 px-2 py-2 text-center w-20">
                    Inheren (K&times;D)
                  </th>
                  <th className="border border-slate-700 px-2 py-2 text-left w-48">
                    Pengendalian Eksisting &amp; RTP
                  </th>
                  <th className="border border-slate-700 px-2 py-2 text-left w-28">
                    PIC &amp; Tenggat
                  </th>
                  <th className="border border-slate-700 px-2 py-2 text-center w-20">
                    Residual (K&times;D)
                  </th>
                  <th className="border border-slate-700 px-2 py-2 text-left w-36">
                    Status &amp; Progres RTP
                  </th>
                  {opts.includeReviewNotes && (
                    <th className="border border-slate-700 px-2 py-2 text-left w-36">
                      Catatan Reviu
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {risks.length === 0 ? (
                  <tr>
                    <td
                      colSpan={opts.includeReviewNotes ? 9 : 8}
                      className="border border-slate-300 py-8 text-center text-slate-400"
                    >
                      Belum ada data risiko yang tercatat.
                    </td>
                  </tr>
                ) : (
                  risks.map((r) => {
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
                    const needMit = inhScore >= Number(settings.riskAppetite);

                    return (
                      <tr key={r.id} className="align-top break-inside-avoid">
                        <td className="border border-slate-300 px-1.5 py-2 text-center">
                          <span className="inline-block px-1.5 py-0.5 rounded bg-slate-900 text-white font-bold text-[9px] whitespace-nowrap">
                            {r.code}
                          </span>
                          <div className="text-[8px] text-slate-500 mt-1">{r.category}</div>
                        </td>
                        <td className="border border-slate-300 px-2 py-2">
                          <div className="font-bold text-slate-900">{r.statement}</div>
                          <div className="text-[9px] text-slate-600 mt-1">
                            <strong>Sasaran:</strong> {r.objective || '-'}
                          </div>
                        </td>
                        <td className="border border-slate-300 px-2 py-2">
                          <div>
                            <strong>Penyebab:</strong> {r.cause || '-'}
                          </div>
                          <div className="mt-1">
                            <strong>Dampak:</strong> {r.impact || '-'}
                          </div>
                        </td>
                        <td className="border border-slate-300 px-1.5 py-2 text-center">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded font-bold text-[9px] border ${inhLvl.badgeClass}`}
                          >
                            {inhScore} ({inhLvl.label})
                          </span>
                          <div className="text-[8px] text-slate-500 mt-1">
                            K:{r.inherentProb} | D:{r.inherentImpact}
                          </div>
                          {needMit && (
                            <div className="text-[8px] font-bold text-red-700 mt-0.5">
                              Wajib Mitigasi
                            </div>
                          )}
                        </td>
                        <td className="border border-slate-300 px-2 py-2">
                          <div>
                            <strong>Eksisting:</strong> {r.existingControl || '-'}
                          </div>
                          <div className="mt-1">
                            <strong>RTP:</strong> {r.rtp || '-'}
                          </div>
                        </td>
                        <td className="border border-slate-300 px-2 py-2">
                          <div className="font-semibold text-slate-800">{r.pic || '-'}</div>
                          <div className="text-[9px] text-slate-500 mt-0.5">
                            {r.deadline || '-'}
                          </div>
                        </td>
                        <td className="border border-slate-300 px-1.5 py-2 text-center">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded font-bold text-[9px] border ${resLvl.badgeClass}`}
                          >
                            {resScore} ({resLvl.label})
                          </span>
                          <div className="text-[8px] text-slate-500 mt-1">
                            K:{r.residualProb} | D:{r.residualImpact}
                          </div>
                        </td>
                        <td className="border border-slate-300 px-2 py-2">
                          <div className="font-bold text-slate-800">{r.rtpStatus}</div>
                          <div className="text-[9px] text-slate-600 mt-0.5">
                            {r.rtpEvidence || '-'}
                          </div>
                        </td>
                        {opts.includeReviewNotes && (
                          <td className="border border-slate-300 px-2 py-2 bg-amber-50/30">
                            {r.reviewNotes || '-'}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {opts.includeSignature && (
              <div className="grid grid-cols-2 gap-8 pt-6 break-inside-avoid text-xs">
                <div className="text-center">
                  <p className="text-slate-600">Disusun oleh,</p>
                  <div className="h-16" />
                  <p className="font-bold text-slate-900 underline">
                    {opts.preparedBy || 'Koordinator Manajemen Risiko'}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-slate-600">Mengetahui / Menyetujui,</p>
                  <div className="h-16" />
                  <p className="font-bold text-slate-900 underline">
                    {opts.approvedBy || profile.picName || 'Pimpinan Entitas'}
                  </p>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-500">
              <span>Dokumen ini dihasilkan otomatis oleh Aplikasi MR Mandiri (100% Offline)</span>
              <span>Waktu Cetak: {printPreviewData.printedAt}</span>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Kop Laporan Berkala */}
            <div className="border-b-2 border-slate-900 pb-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded bg-indigo-900 text-white text-[10px] font-bold uppercase tracking-wider">
                    Laporan {opts.reportFrequency} Manajemen Risiko
                  </span>
                  <h1 className="text-xl font-extrabold text-slate-900 mt-1.5 uppercase">
                    {profile.entityName}
                  </h1>
                  <p className="text-xs font-semibold text-slate-700 mt-0.5">
                    Periode Pelaporan: {opts.reportPeriodLabel}
                    {opts.reportNumber ? ` • No. Dokumen: ${opts.reportNumber}` : ''}
                  </p>
                </div>
                <div className="text-right text-[10px] text-slate-600 shrink-0">
                  <div>
                    <strong>Tahun Evaluasi:</strong> {profile.period}
                  </div>
                  <div>
                    <strong>Selera Risiko:</strong> &ge; {settings.riskAppetite}
                  </div>
                  <div>
                    <strong>Dicetak pada:</strong>
                  </div>
                  <div className="font-semibold text-slate-800">{printPreviewData.printedAt}</div>
                </div>
              </div>
            </div>

            {/* 1. Ringkasan Eksekutif & 4 Indikator Utama */}
            <section className="space-y-3 break-inside-avoid">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-indigo-900 border-b border-slate-300 pb-1">
                1. Ringkasan Eksekutif
              </h2>
              <div className="grid grid-cols-4 gap-3">
                <div className="border border-slate-300 rounded-lg p-3 bg-slate-50 text-center">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Total Risiko</div>
                  <div className="text-xl font-extrabold text-slate-900 mt-1">
                    {metrics.totalRisks}
                  </div>
                  <div className="text-[9px] text-slate-500">Teridentifikasi</div>
                </div>
                <div className="border border-red-200 rounded-lg p-3 bg-red-50 text-center">
                  <div className="text-[10px] font-bold text-red-700 uppercase">Wajib Mitigasi</div>
                  <div className="text-xl font-extrabold text-red-700 mt-1">
                    {metrics.aboveAppetite}
                  </div>
                  <div className="text-[9px] text-red-600">
                    Skor &ge; {settings.riskAppetite}
                  </div>
                </div>
                <div className="border border-emerald-200 rounded-lg p-3 bg-emerald-50 text-center">
                  <div className="text-[10px] font-bold text-emerald-700 uppercase">
                    Infrastruktur MR
                  </div>
                  <div className="text-xl font-extrabold text-emerald-700 mt-1">
                    {metrics.checklistScore}%
                  </div>
                  <div className="text-[9px] text-emerald-600">
                    Skor Kesiapan ({checklists.length} item)
                  </div>
                </div>
                <div className="border border-indigo-200 rounded-lg p-3 bg-indigo-50 text-center">
                  <div className="text-[10px] font-bold text-indigo-700 uppercase">Progres RTP</div>
                  <div className="text-xl font-extrabold text-indigo-700 mt-1">
                    {metrics.rtpProgress}%
                  </div>
                  <div className="text-[9px] text-indigo-600">
                    {metrics.rtpDone}/{metrics.rtpTotal} Selesai
                  </div>
                </div>
              </div>

              {opts.executiveSummary && (
                <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3 whitespace-pre-line">
                  {opts.executiveSummary}
                </p>
              )}

              <div className="grid grid-cols-6 gap-2 pt-1">
                {metrics.categoryCounts.map((cat) => (
                  <div
                    key={cat.name}
                    className="border border-slate-200 rounded p-2 text-center bg-white"
                  >
                    <div className="text-[9px] font-bold text-indigo-700">{cat.code}</div>
                    <div className="text-sm font-extrabold text-slate-900">{cat.count}</div>
                    <div className="text-[8px] text-slate-500 truncate">{cat.name}</div>
                  </div>
                ))}
              </div>
            </section>

            {/* 2. Perbandingan Peta Risiko */}
            {opts.includeHeatmap && (
              <section className="space-y-3 break-inside-avoid">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-indigo-900 border-b border-slate-300 pb-1">
                  2. Peta Profil Risiko (Inheren vs. Target Residual)
                </h2>
                <p className="text-[10px] text-slate-600">
                  Model Matriks: <strong>{activePresetLabel}</strong> &bull; Batas Level:{' '}
                  {settings.levelLabels.low} (1–{settings.thresholds.lowMax}),{' '}
                  {settings.levelLabels.medium} ({settings.thresholds.lowMax + 1}–
                  {settings.thresholds.mediumMax}), {settings.levelLabels.high} (
                  {settings.thresholds.mediumMax + 1}–{settings.thresholds.highMax}),{' '}
                  {settings.levelLabels.veryHigh} (&ge;{settings.thresholds.highMax + 1}).
                </p>
                <div className="grid grid-cols-2 gap-4">
                  {renderMiniHeatmap('Peta Risiko Inheren', inherentCellMap)}
                  {renderMiniHeatmap('Peta Target Risiko Residual', residualCellMap)}
                </div>
              </section>
            )}

            {/* 3. Daftar Risiko Prioritas */}
            {opts.includePriorityRisks && (
              <section className="space-y-2.5">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-indigo-900 border-b border-slate-300 pb-1">
                  3. Daftar Risiko Prioritas (Skor Inheren &ge; {settings.riskAppetite}) &amp;
                  Status Mitigasi
                </h2>
                <table className="w-full border-collapse text-[10px]">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="border border-slate-700 px-2 py-1.5 text-center w-16">Kode</th>
                      <th className="border border-slate-700 px-2 py-1.5 text-left">
                        Pernyataan Risiko &amp; Rencana Mitigasi (RTP)
                      </th>
                      <th className="border border-slate-700 px-2 py-1.5 text-center w-20">
                        Inheren &rarr; Residual
                      </th>
                      <th className="border border-slate-700 px-2 py-1.5 text-left w-28">
                        PIC &amp; Tenggat
                      </th>
                      <th className="border border-slate-700 px-2 py-1.5 text-left w-32">
                        Status &amp; Progres
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {priorityRisks.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="border border-slate-300 py-4 text-center text-slate-500"
                        >
                          Tidak ada risiko yang melampaui ambang batas selera risiko.
                        </td>
                      </tr>
                    ) : (
                      priorityRisks.map((r) => {
                        const inh = getMatrixScore(
                          settings.matrix,
                          r.inherentProb,
                          r.inherentImpact
                        );
                        const res = getMatrixScore(
                          settings.matrix,
                          r.residualProb,
                          r.residualImpact
                        );
                        return (
                          <tr key={r.id} className="align-top break-inside-avoid">
                            <td className="border border-slate-300 px-1.5 py-1.5 text-center font-bold">
                              {r.code}
                            </td>
                            <td className="border border-slate-300 px-2 py-1.5">
                              <div className="font-bold text-slate-900">{r.statement}</div>
                              <div className="text-[9px] text-slate-600 mt-0.5">
                                <strong>RTP:</strong> {r.rtp || '-'}
                              </div>
                              {opts.includeReviewNotes && r.reviewNotes && (
                                <div className="text-[9px] text-amber-800 mt-0.5 italic">
                                  <strong>Catatan Reviu:</strong> {r.reviewNotes}
                                </div>
                              )}
                            </td>
                            <td className="border border-slate-300 px-1.5 py-1.5 text-center font-bold">
                              <span className="text-red-700">{inh}</span> &rarr;{' '}
                              <span className="text-emerald-700">{res}</span>
                            </td>
                            <td className="border border-slate-300 px-2 py-1.5">
                              <div className="font-semibold">{r.pic || '-'}</div>
                              <div className="text-[9px] text-slate-500">{r.deadline || '-'}</div>
                            </td>
                            <td className="border border-slate-300 px-2 py-1.5">
                              <div className="font-bold">{r.rtpStatus}</div>
                              <div className="text-[9px] text-slate-600">
                                {r.rtpEvidence || '-'}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </section>
            )}

            {/* 4. Checklist */}
            {opts.includeChecklist && (
              <section className="space-y-2.5 break-inside-avoid">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-indigo-900 border-b border-slate-300 pb-1">
                  4. Ringkasan Kesiapan Infrastruktur Manajemen Risiko ({metrics.checklistScore}%)
                </h2>
                <table className="w-full border-collapse text-[10px]">
                  <thead>
                    <tr className="bg-slate-800 text-white">
                      <th className="border border-slate-700 px-2 py-1.5 text-center w-8">No</th>
                      <th className="border border-slate-700 px-2 py-1.5 text-left">
                        Item Infrastruktur
                      </th>
                      <th className="border border-slate-700 px-2 py-1.5 text-center w-20">
                        Status
                      </th>
                      <th className="border border-slate-700 px-2 py-1.5 text-left w-36">
                        No. Dokumen / Ket.
                      </th>
                      <th className="border border-slate-700 px-2 py-1.5 text-left w-40">
                        Catatan Kekurangan
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {checklists.map((c, idx) => (
                      <tr key={c.id} className="align-top">
                        <td className="border border-slate-300 px-1.5 py-1 text-center">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-300 px-2 py-1 font-medium">
                          {c.itemName}
                        </td>
                        <td className="border border-slate-300 px-1.5 py-1 text-center font-bold">
                          {c.status}
                        </td>
                        <td className="border border-slate-300 px-2 py-1">
                          {c.docReference || '-'}
                        </td>
                        <td className="border border-slate-300 px-2 py-1">{c.notes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}

            {/* 4b. Ringkasan Kejadian Risiko */}
            {metrics.totalLossEvents > 0 && (
              <section className="space-y-2 break-inside-avoid">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-red-800 border-b border-red-200 pb-1">
                  Ringkasan Kejadian Risiko (Loss Event) &mdash; {metrics.totalLossEvents} Insiden
                  (Est. Kerugian: {formatRupiah(metrics.totalFinancialLoss)})
                </h2>
                <table className="w-full border-collapse text-[10px]">
                  <thead>
                    <tr className="bg-red-900 text-white">
                      <th className="border border-red-800 px-2 py-1 text-center w-16">Kode</th>
                      <th className="border border-red-800 px-2 py-1 text-center w-20">Tanggal</th>
                      <th className="border border-red-800 px-2 py-1 text-left">
                        Kronologi Kejadian &amp; Penanganan
                      </th>
                      <th className="border border-red-800 px-2 py-1 text-right w-28">
                        Est. Kerugian
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {risks.flatMap((r) =>
                      (r.lossEvents || []).map((ev) => (
                        <tr key={ev.id} className="align-top">
                          <td className="border border-slate-300 px-1.5 py-1 text-center font-bold">
                            {r.code}
                          </td>
                          <td className="border border-slate-300 px-1.5 py-1 text-center">
                            {ev.date || '-'}
                          </td>
                          <td className="border border-slate-300 px-2 py-1">
                            <div className="font-semibold">{ev.description}</div>
                            {ev.actionTaken && (
                              <div className="text-[9px] text-slate-600 mt-0.5">
                                <strong>Penanganan:</strong> {ev.actionTaken}
                              </div>
                            )}
                          </td>
                          <td className="border border-slate-300 px-2 py-1 text-right font-semibold">
                            {formatRupiah(ev.financialLoss)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </section>
            )}

            {/* 5. Blok Pengesahan */}
            {opts.includeSignature && (
              <div className="grid grid-cols-2 gap-8 pt-6 break-inside-avoid text-xs">
                <div className="text-center">
                  <p className="text-slate-600">Disusun oleh,</p>
                  <p className="text-[11px] text-slate-500">Tim / Koordinator Manajemen Risiko</p>
                  <div className="h-16" />
                  <p className="font-bold text-slate-900 underline">
                    {opts.preparedBy || 'Koordinator Manajemen Risiko'}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-slate-600">Mengetahui / Menyetujui,</p>
                  <p className="text-[11px] text-slate-500">Pimpinan / Pemilik Risiko</p>
                  <div className="h-16" />
                  <p className="font-bold text-slate-900 underline">
                    {opts.approvedBy || profile.picName || 'Pimpinan Entitas'}
                  </p>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-500">
              <span>
                Laporan {opts.reportFrequency} MR &bull; {profile.entityName}
              </span>
              <span>
                Dicetak oleh {printPreviewData.printedBy} pada {printPreviewData.printedAt}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
