import { useState, useCallback } from 'react';
import { ROLE_META } from '../constants/defaults';
import { formatPrintTimestamp } from '../utils/riskHelpers';

const createInitialPdfOptions = (period) => ({
  reportFrequency: 'Triwulanan',
  reportPeriodLabel: `Triwulan IV Tahun ${period || new Date().getFullYear()}`,
  reportNumber: '',
  includeReviewNotes: true,
  includeHeatmap: true,
  includeChecklist: true,
  includePriorityRisks: true,
  includeSignature: true,
  executiveSummary: '',
  preparedBy: '',
  approvedBy: '',
});

// Modal opsi PDF, print preview, dan simpan PDF (Electron) / window.print (browser)
export function usePdfExport({ profile, settings, metrics, currentUser, showToast }) {
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfType, setPdfType] = useState('register_table');
  const [pdfOptions, setPdfOptions] = useState(() => createInitialPdfOptions(profile.period));
  const [printPreviewData, setPrintPreviewData] = useState(null);
  const [isSavingPdf, setIsSavingPdf] = useState(false);

  const resetPdfOptions = useCallback(
    (period) => setPdfOptions(createInitialPdfOptions(period)),
    []
  );

  const openPdfModal = () => {
    const defaultSummary = `Pada periode pelaporan ini, ${profile.entityName || 'entitas'} telah mengidentifikasi sebanyak ${metrics.totalRisks} risiko, dengan ${metrics.aboveAppetite} risiko berada di atas selera risiko (skor >= ${settings.riskAppetite}) yang memerlukan mitigasi prioritas. Tingkat kesiapan infrastruktur manajemen risiko mencapai ${metrics.checklistScore}%, sedangkan progres penyelesaian Rencana Tindak Pengendalian (RTP) tercatat sebesar ${metrics.rtpProgress}% (${metrics.rtpDone} dari ${metrics.rtpTotal} rencana mitigasi selesai).`;

    setPdfOptions((prev) => ({
      ...prev,
      reportPeriodLabel:
        prev.reportPeriodLabel || `Triwulan IV Tahun ${profile.period || new Date().getFullYear()}`,
      executiveSummary: prev.executiveSummary || defaultSummary,
      preparedBy: prev.preparedBy || currentUser?.fullName || 'Koordinator Manajemen Risiko',
      approvedBy: prev.approvedBy || profile.picName || 'Pimpinan Entitas',
    }));
    setPdfModalOpen(true);
  };

  const handleFrequencyChange = (freq) => {
    const yr = profile.period || String(new Date().getFullYear());
    const presetLabels = {
      Mingguan: `Minggu ke-1 Desember ${yr}`,
      Bulanan: `Bulan Desember ${yr}`,
      Triwulanan: `Triwulan IV Tahun ${yr}`,
      Semesteran: `Semester II Tahun ${yr}`,
      Tahunan: `Tahun Buku ${yr}`,
    };
    setPdfOptions((prev) => ({
      ...prev,
      reportFrequency: freq,
      reportPeriodLabel: presetLabels[freq] || `Periode ${yr}`,
    }));
  };

  const handleLaunchPrintPreview = (e) => {
    e.preventDefault();
    setPrintPreviewData({
      type: pdfType,
      printedAt: formatPrintTimestamp(new Date()),
      printedBy: currentUser?.fullName || '-',
      printedRole: ROLE_META[currentUser?.role]?.label || currentUser?.role || '-',
      options: { ...pdfOptions },
    });
    setPdfModalOpen(false);
  };

  const handleExecutePdfExport = async () => {
    if (!printPreviewData) return;
    const isTableMode = printPreviewData.type === 'register_table';
    const safeEntity = (profile.entityName || 'MR_Mandiri').replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = isTableMode
      ? `Risk_Register_${safeEntity}_${profile.period}.pdf`
      : `Laporan_${printPreviewData.options.reportFrequency}_MR_${safeEntity}_${profile.period}.pdf`;

    if (typeof window !== 'undefined' && typeof window.electronAPI?.savePdf === 'function') {
      try {
        setIsSavingPdf(true);
        const res = await window.electronAPI.savePdf({
          landscape: isTableMode,
          fileName,
        });
        if (res?.success) {
          showToast(`PDF berhasil disimpan: ${res.filePath}`);
        } else if (!res?.canceled) {
          showToast(res?.error || 'Gagal menyimpan file PDF.', 'error');
        }
      } catch (err) {
        showToast(`Gagal menyimpan PDF: ${err?.message || 'Terjadi kesalahan'}`, 'error');
      } finally {
        setIsSavingPdf(false);
      }
      return;
    }

    window.print();
  };

  return {
    pdfModalOpen,
    setPdfModalOpen,
    pdfType,
    setPdfType,
    pdfOptions,
    setPdfOptions,
    printPreviewData,
    setPrintPreviewData,
    isSavingPdf,
    resetPdfOptions,
    openPdfModal,
    handleFrequencyChange,
    handleLaunchPrintPreview,
    handleExecutePdfExport,
  };
}
