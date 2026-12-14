import { DEFAULT_RISK_CODE_CONFIG, DEFAULT_SETTINGS, MATRIX_PRESETS } from '../constants/defaults';
import { formatRiskCode, getMatrixScore, getRiskLevel } from './riskHelpers';
import { buildAuditExportRows } from './auditLog';

const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

const LEVEL_STYLES = {
  low: { fill: 'FFD1FAE5', font: 'FF065F46' },
  medium: { fill: 'FFFEF3C7', font: 'FF92400E' },
  high: { fill: 'FFFFEDD5', font: 'FF9A3412' },
  veryHigh: { fill: 'FFFEE2E2', font: 'FF991B1B' },
};

const MATRIX_HEATMAP_STYLES = {
  low: { fill: 'FF6EE7B7', font: 'FF064E3B' },
  medium: { fill: 'FFFDE047', font: 'FF713F12' },
  high: { fill: 'FFFB923C', font: 'FFFFFFFF' },
  veryHigh: { fill: 'FFEF4444', font: 'FFFFFFFF' },
};

function sanitizeText(val, fallback = '-') {
  if (val === null || val === undefined) return fallback;
  const str = String(val).trim();
  if (!str) return fallback;
  // Cegah Excel menginterpretasikan teks biasa sebagai formula
  if (/^[=+@]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

function applyTitleBanner(ws, totalCols, title, subtitle) {
  ws.mergeCells(1, 1, 1, totalCols);
  const titleCell = ws.getCell(1, 1);
  titleCell.value = title;
  titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF18181B' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(1).height = 30;

  ws.mergeCells(2, 1, 2, totalCols);
  const subCell = ws.getCell(2, 1);
  subCell.value = subtitle;
  subCell.font = { name: 'Calibri', size: 10, italic: false, color: { argb: 'FF3F3F46' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF4F4F5' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(2).height = 22;

  ws.getRow(3).height = 8; // spasi kosong sebelum header tabel
}

function styleTableHeaderRow(row) {
  row.height = 30;
  row.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = THIN_BORDER;
  });
}

function styleDataCell(cell, { align = 'left', bold = false, zebra = false, fillArgb, fontArgb } = {}) {
  cell.font = {
    name: 'Calibri',
    size: 10,
    bold,
    color: { argb: fontArgb || 'FF18181B' },
  };
  cell.alignment = {
    vertical: 'top',
    horizontal: align,
    wrapText: true,
  };
  cell.border = THIN_BORDER;
  if (fillArgb) {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillArgb } };
  } else if (zebra) {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  }
}

function applyBadgeStyle(cell, fillArgb, fontArgb) {
  cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: fontArgb } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillArgb } };
  cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  cell.border = THIN_BORDER;
}

export async function exportToExcelWorkbook(profile, settings, checklists, risks) {
  const excelModule = await import('exceljs');
  const ExcelJS = excelModule.default?.Workbook ? excelModule.default : excelModule;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'MR Mandiri';
  workbook.created = new Date();
  workbook.modified = new Date();

  const entityName = profile.entityName || 'Entitas';
  const period = profile.period || String(new Date().getFullYear());
  const picName = profile.picName || '-';
  const presetLabel =
    settings.preset === 'custom'
      ? 'Kustom Manual'
      : MATRIX_PRESETS[settings.preset]?.name || 'Standar';

  // ==========================================================================
  // SHEET 1: CHECKLIST INFRASTRUKTUR
  // ==========================================================================
  const wsCheck = workbook.addWorksheet('Checklist_Infrastruktur', {
    views: [{ state: 'frozen', ySplit: 4 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  const weights = settings.checklistWeights || DEFAULT_SETTINGS.checklistWeights;
  const checklistScore =
    checklists.length === 0
      ? 0
      : Math.round(
          checklists.reduce((acc, item) => acc + Number(weights[item.status] ?? 0), 0) /
            checklists.length
        );

  applyTitleBanner(
    wsCheck,
    6,
    `CHECKLIST INFRASTRUKTUR MANAJEMEN RISIKO — ${entityName.toUpperCase()}`,
    `Periode: ${period}   |   Penanggung Jawab: ${picName}   |   Skor Kesiapan Infrastruktur: ${checklistScore}% (${checklists.length} Item)`
  );

  wsCheck.columns = [
    { key: 'no', width: 7 },
    { key: 'item', width: 46 },
    { key: 'status', width: 16 },
    { key: 'weight', width: 13 },
    { key: 'doc', width: 32 },
    { key: 'notes', width: 38 },
  ];

  const checkHeaderRow = wsCheck.getRow(4);
  checkHeaderRow.values = [
    'No',
    'Item Infrastruktur Manajemen Risiko',
    'Status',
    'Bobot (%)',
    'Keterangan / Nomor Dokumen',
    'Catatan Kekurangan',
  ];
  styleTableHeaderRow(checkHeaderRow);
  wsCheck.autoFilter = { from: 'A4', to: 'F4' };

  checklists.forEach((item, idx) => {
    const row = wsCheck.addRow([
      idx + 1,
      sanitizeText(item.itemName),
      sanitizeText(item.status),
      Number(weights[item.status] ?? 0),
      sanitizeText(item.docReference),
      sanitizeText(item.notes),
    ]);
    const zebra = idx % 2 === 1;
    styleDataCell(row.getCell(1), { align: 'center', zebra });
    styleDataCell(row.getCell(2), { align: 'left', bold: true, zebra });
    styleDataCell(row.getCell(4), { align: 'center', zebra });
    row.getCell(4).numFmt = '0"%"';
    styleDataCell(row.getCell(5), { align: 'left', zebra });
    styleDataCell(row.getCell(6), { align: 'left', zebra });

    if (item.status === 'Ada') {
      applyBadgeStyle(row.getCell(3), 'FFD1FAE5', 'FF065F46');
    } else if (item.status === 'Proses') {
      applyBadgeStyle(row.getCell(3), 'FFFEF3C7', 'FF92400E');
    } else {
      applyBadgeStyle(row.getCell(3), 'FFFEE2E2', 'FF991B1B');
    }
  });

  // Baris Ringkasan Skor Kesiapan
  if (checklists.length > 0) {
    const lastRowNum = 4 + checklists.length;
    const sumRow = wsCheck.addRow([
      '',
      'RATA-RATA SKOR KESIAPAN INFRASTRUKTUR',
      '',
      { formula: `ROUND(AVERAGE(D5:D${lastRowNum}),0)` },
      '',
      '',
    ]);
    sumRow.height = 24;
    for (let c = 1; c <= 6; c++) {
      styleDataCell(sumRow.getCell(c), {
        align: c === 4 ? 'center' : 'left',
        bold: true,
        fillArgb: 'FFECFDF5',
        fontArgb: 'FF065F46',
      });
    }
    sumRow.getCell(4).numFmt = '0"%"';
  }

  // ==========================================================================
  // SHEET 2: RISK REGISTER
  // ==========================================================================
  const wsRisk = workbook.addWorksheet('Risk_Register', {
    views: [{ state: 'frozen', xSplit: 1, ySplit: 4 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  applyTitleBanner(
    wsRisk,
    25,
    `DAFTAR RISIKO (RISK REGISTER) — ${entityName.toUpperCase()}`,
    `Periode: ${period}   |   Model Matriks: ${presetLabel}   |   Selera Risiko (Wajib Mitigasi): >= ${settings.riskAppetite}   |   Total Risiko: ${risks.length}`
  );

  wsRisk.columns = [
    { width: 14 }, // 1. Kode
    { width: 28 }, // 2. Sasaran
    { width: 16 }, // 3. Kategori
    { width: 36 }, // 4. Pernyataan Risiko
    { width: 30 }, // 5. Penyebab
    { width: 30 }, // 6. Dampak
    { width: 9 },  // 7. K Inheren
    { width: 9 },  // 8. D Inheren
    { width: 11 }, // 9. Skor Inheren
    { width: 15 }, // 10. Level Inheren
    { width: 16 }, // 11. Status Mitigasi
    { width: 30 }, // 12. Pengendalian Eksisting
    { width: 36 }, // 13. RTP
    { width: 22 }, // 14. PIC
    { width: 14 }, // 15. Tenggat
    { width: 9 },  // 16. K Target Res
    { width: 9 },  // 17. D Target Res
    { width: 11 }, // 18. Skor Target Res
    { width: 15 }, // 19. Level Target Res
    { width: 12 }, // 20. Skor Aktual
    { width: 16 }, // 21. Level Aktual
    { width: 11 }, // 22. Jml Kejadian
    { width: 14 }, // 23. Status RTP
    { width: 30 }, // 24. Progres / Bukti
    { width: 30 }, // 25. Catatan Reviu
  ];

  const riskHeaderRow = wsRisk.getRow(4);
  riskHeaderRow.values = [
    'Kode',
    'Sasaran / Tujuan',
    'Kategori',
    'Pernyataan Risiko',
    'Penyebab',
    'Dampak',
    'K (Inh.)',
    'D (Inh.)',
    'Skor Inheren',
    'Level Inheren',
    'Status Mitigasi',
    'Pengendalian Eksisting',
    'Rencana Tindak Pengendalian (RTP)',
    'PIC / Unit',
    'Tenggat',
    'K (Res.)',
    'D (Res.)',
    'Skor Target Res.',
    'Level Target Res.',
    'Skor Aktual',
    'Level Residual Aktual',
    'Jml Insiden',
    'Status RTP',
    'Progres / Bukti Tindak Lanjut',
    'Catatan Reviu',
  ];
  styleTableHeaderRow(riskHeaderRow);
  wsRisk.autoFilter = { from: 'A4', to: 'Y4' };

  risks.forEach((r, idx) => {
    const inhScore = getMatrixScore(settings.matrix, r.inherentProb, r.inherentImpact);
    const resScore = getMatrixScore(settings.matrix, r.residualProb, r.residualImpact);
    const inhLvl = getRiskLevel(inhScore, settings.thresholds, settings.levelLabels);
    const resLvl = getRiskLevel(resScore, settings.thresholds, settings.levelLabels);
    const needMit = inhScore >= Number(settings.riskAppetite);

    const hasActual = Boolean(r.actualResidualProb && r.actualResidualImpact);
    const actScore = hasActual
      ? getMatrixScore(settings.matrix, r.actualResidualProb, r.actualResidualImpact)
      : null;
    const actLvl = hasActual
      ? getRiskLevel(actScore, settings.thresholds, settings.levelLabels)
      : null;
    const lossCount = Array.isArray(r.lossEvents) ? r.lossEvents.length : 0;

    const row = wsRisk.addRow([
      sanitizeText(r.code),
      sanitizeText(r.objective),
      sanitizeText(r.category),
      sanitizeText(r.statement),
      sanitizeText(r.cause),
      sanitizeText(r.impact),
      Number(r.inherentProb) || 0,
      Number(r.inherentImpact) || 0,
      inhScore,
      inhLvl.label,
      needMit ? 'Wajib Mitigasi' : 'Diterima',
      sanitizeText(r.existingControl),
      sanitizeText(r.rtp),
      sanitizeText(r.pic),
      sanitizeText(r.deadline),
      Number(r.residualProb) || 0,
      Number(r.residualImpact) || 0,
      resScore,
      resLvl.label,
      hasActual ? actScore : '-',
      hasActual ? actLvl.label : 'Belum Dinilai',
      lossCount,
      sanitizeText(r.rtpStatus),
      sanitizeText(r.rtpEvidence),
      sanitizeText(r.reviewNotes),
    ]);

    const zebra = idx % 2 === 1;
    const centerCols = new Set([1, 7, 8, 9, 15, 16, 17, 18, 20, 22]);
    for (let c = 1; c <= 25; c++) {
      styleDataCell(row.getCell(c), {
        align: centerCols.has(c) ? 'center' : 'left',
        bold: c === 1 || c === 9 || c === 18,
        zebra,
      });
    }

    // Warnai badge level & status
    const inhStyle = LEVEL_STYLES[inhLvl.key] || LEVEL_STYLES.low;
    applyBadgeStyle(row.getCell(10), inhStyle.fill, inhStyle.font);

    if (needMit) {
      applyBadgeStyle(row.getCell(11), 'FFFEE2E2', 'FF991B1B');
    } else {
      applyBadgeStyle(row.getCell(11), 'FFD1FAE5', 'FF065F46');
    }

    const resStyle = LEVEL_STYLES[resLvl.key] || LEVEL_STYLES.low;
    applyBadgeStyle(row.getCell(19), resStyle.fill, resStyle.font);

    if (hasActual && actLvl) {
      const actStyle = LEVEL_STYLES[actLvl.key] || LEVEL_STYLES.low;
      applyBadgeStyle(row.getCell(21), actStyle.fill, actStyle.font);
    } else {
      applyBadgeStyle(row.getCell(21), 'FFF1F5F9', 'FF64748B');
    }

    if (r.rtpStatus === 'Selesai') {
      applyBadgeStyle(row.getCell(23), 'FFD1FAE5', 'FF065F46');
    } else if (r.rtpStatus === 'Berjalan') {
      applyBadgeStyle(row.getCell(23), 'FFE0F2FE', 'FF075985');
    } else {
      applyBadgeStyle(row.getCell(23), 'FFF1F5F9', 'FF475569');
    }
  });

  // ==========================================================================
  // SHEET 3: KEJADIAN RISIKO (LOSS EVENT LOG)
  // ==========================================================================
  const wsLoss = workbook.addWorksheet('Kejadian_Risiko', {
    views: [{ state: 'frozen', ySplit: 4 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  applyTitleBanner(
    wsLoss,
    7,
    `LOG KEJADIAN RISIKO (LOSS EVENT) — ${entityName.toUpperCase()}`,
    `Periode: ${period}   |   Catatan Insiden Aktual & Estimasi Kerugian Finansial / Non-Finansial`
  );

  wsLoss.columns = [
    { width: 14 },
    { width: 34 },
    { width: 15 },
    { width: 38 },
    { width: 22 },
    { width: 28 },
    { width: 32 },
  ];

  const lossHeaderRow = wsLoss.getRow(4);
  lossHeaderRow.values = [
    'Kode Risiko',
    'Pernyataan Risiko',
    'Tanggal Kejadian',
    'Kronologi / Uraian Kejadian',
    'Estimasi Kerugian (Rp)',
    'Dampak Non-Finansial',
    'Penanganan Darurat / Tindak Lanjut',
  ];
  styleTableHeaderRow(lossHeaderRow);
  wsLoss.autoFilter = { from: 'A4', to: 'G4' };

  const allLossEvents = [];
  risks.forEach((r) => {
    (r.lossEvents || []).forEach((ev) => {
      allLossEvents.push({ riskCode: r.code, statement: r.statement, ...ev });
    });
  });

  if (allLossEvents.length === 0) {
    const emptyRow = wsLoss.addRow(['Belum ada kejadian risiko (insiden) yang tercatat.']);
    wsLoss.mergeCells(5, 1, 5, 7);
    styleDataCell(emptyRow.getCell(1), { align: 'center', fontArgb: 'FF64748B' });
    emptyRow.height = 28;
  } else {
    allLossEvents.forEach((ev, idx) => {
      const row = wsLoss.addRow([
        sanitizeText(ev.riskCode),
        sanitizeText(ev.statement),
        sanitizeText(ev.date),
        sanitizeText(ev.description),
        Number(ev.financialLoss) || 0,
        sanitizeText(ev.nonFinancialImpact),
        sanitizeText(ev.actionTaken),
      ]);
      const zebra = idx % 2 === 1;
      styleDataCell(row.getCell(1), { align: 'center', bold: true, zebra });
      styleDataCell(row.getCell(2), { align: 'left', zebra });
      styleDataCell(row.getCell(3), { align: 'center', zebra });
      styleDataCell(row.getCell(4), { align: 'left', zebra });
      styleDataCell(row.getCell(5), { align: 'right', bold: true, zebra });
      row.getCell(5).numFmt = '"Rp "#,##0';
      styleDataCell(row.getCell(6), { align: 'left', zebra });
      styleDataCell(row.getCell(7), { align: 'left', zebra });
    });

    const lastLossRow = 4 + allLossEvents.length;
    const totalRow = wsLoss.addRow([
      '',
      '',
      '',
      `TOTAL ESTIMASI KERUGIAN (${allLossEvents.length} INSIDEN)`,
      { formula: `SUM(E5:E${lastLossRow})` },
      '',
      '',
    ]);
    totalRow.height = 24;
    for (let c = 1; c <= 7; c++) {
      styleDataCell(totalRow.getCell(c), {
        align: c === 5 ? 'right' : 'left',
        bold: true,
        fillArgb: 'FFFFF7ED',
        fontArgb: 'FF9A3412',
      });
    }
    totalRow.getCell(5).numFmt = '"Rp "#,##0';
  }

  // ==========================================================================
  // SHEET 4: PARAMETER & MATRIKS 5x5
  // ==========================================================================
  const wsParam = workbook.addWorksheet('Parameter_Matriks', {
    pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  applyTitleBanner(
    wsParam,
    6,
    `PENGATURAN PARAMETER & MATRIKS RISIKO — ${entityName.toUpperCase()}`,
    `Periode: ${period}   |   Model Matriks: ${presetLabel}`
  );

  wsParam.columns = [
    { width: 32 },
    { width: 22 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
  ];

  const codeCfg = settings.riskCodeConfig || DEFAULT_RISK_CODE_CONFIG;
  const sampleCode = formatRiskCode(codeCfg, settings.categories?.[0]?.code || 'OPR', 1);

  const metaHeader = wsParam.getRow(4);
  metaHeader.values = ['Parameter', 'Nilai Aktif'];
  wsParam.mergeCells(4, 2, 4, 6);
  styleTableHeaderRow(metaHeader);

  const paramRows = [
    ['Model Matriks', presetLabel],
    ['Selera Risiko (Wajib Mitigasi >=)', Number(settings.riskAppetite)],
    [
      'Format Kode Risiko',
      `${sampleCode} (${codeCfg.numberingMode === 'per_category' ? 'Urut Per Kategori' : 'Urut Global'})`,
    ],
    [
      'Bobot Checklist',
      `Ada = ${weights.Ada}%, Proses = ${weights.Proses}%, Belum Ada = ${weights['Belum Ada']}%`,
    ],
    [
      'Batas Level Risiko',
      `${settings.levelLabels.low} (1–${settings.thresholds.lowMax}), ${settings.levelLabels.medium} (${settings.thresholds.lowMax + 1}–${settings.thresholds.mediumMax}), ${settings.levelLabels.high} (${settings.thresholds.mediumMax + 1}–${settings.thresholds.highMax}), ${settings.levelLabels.veryHigh} (>=${settings.thresholds.highMax + 1})`,
    ],
  ];

  paramRows.forEach(([label, value], i) => {
    const rNum = 5 + i;
    const row = wsParam.getRow(rNum);
    row.values = [label, value];
    wsParam.mergeCells(rNum, 2, rNum, 6);
    styleDataCell(row.getCell(1), { bold: true, zebra: i % 2 === 1 });
    styleDataCell(row.getCell(2), { zebra: i % 2 === 1 });
    for (let c = 3; c <= 6; c++) row.getCell(c).border = THIN_BORDER;
  });

  // Matriks 5x5 Berwarna (Heatmap)
  const matStart = 11;
  const matHeader = wsParam.getRow(matStart);
  matHeader.values = ['MATRIKS SKOR 5×5 (K \\ D)', 'Dampak 1', 'Dampak 2', 'Dampak 3', 'Dampak 4', 'Dampak 5'];
  styleTableHeaderRow(matHeader);

  [5, 4, 3, 2, 1].forEach((prob, idx) => {
    const pIdx = prob - 1;
    const row = wsParam.getRow(matStart + 1 + idx);
    row.height = 24;
    const labelCell = row.getCell(1);
    labelCell.value = `K${prob} — ${settings.probabilityScale[pIdx]?.label || ''}`;
    styleDataCell(labelCell, { bold: true, fillArgb: 'FFF1F5F9' });
    labelCell.alignment = { vertical: 'middle', horizontal: 'left' };

    for (let iIdx = 0; iIdx < 5; iIdx++) {
      const score = settings.matrix[pIdx][iIdx];
      const lvl = getRiskLevel(score, settings.thresholds, settings.levelLabels);
      const hm = MATRIX_HEATMAP_STYLES[lvl.key] || MATRIX_HEATMAP_STYLES.low;
      const cell = row.getCell(iIdx + 2);
      cell.value = score;
      applyBadgeStyle(cell, hm.fill, hm.font);
    }
  });

  // Skala Kemungkinan
  const probStart = matStart + 7;
  const probHeader = wsParam.getRow(probStart);
  probHeader.values = ['SKALA KEMUNGKINAN (1–5)', 'Label', 'Kriteria / Deskripsi'];
  wsParam.mergeCells(probStart, 3, probStart, 6);
  styleTableHeaderRow(probHeader);

  settings.probabilityScale.forEach((p, idx) => {
    const rNum = probStart + 1 + idx;
    const row = wsParam.getRow(rNum);
    row.values = [`Level ${p.level}`, p.label, p.desc];
    wsParam.mergeCells(rNum, 3, rNum, 6);
    styleDataCell(row.getCell(1), { align: 'center', bold: true, zebra: idx % 2 === 1 });
    styleDataCell(row.getCell(2), { bold: true, zebra: idx % 2 === 1 });
    styleDataCell(row.getCell(3), { zebra: idx % 2 === 1 });
    for (let c = 4; c <= 6; c++) row.getCell(c).border = THIN_BORDER;
  });

  // Skala Dampak
  const impStart = probStart + settings.probabilityScale.length + 2;
  const impHeader = wsParam.getRow(impStart);
  impHeader.values = ['SKALA DAMPAK (1–5)', 'Label', 'Kriteria / Deskripsi'];
  wsParam.mergeCells(impStart, 3, impStart, 6);
  styleTableHeaderRow(impHeader);

  settings.impactScale.forEach((imp, idx) => {
    const rNum = impStart + 1 + idx;
    const row = wsParam.getRow(rNum);
    row.values = [`Level ${imp.level}`, imp.label, imp.desc];
    wsParam.mergeCells(rNum, 3, rNum, 6);
    styleDataCell(row.getCell(1), { align: 'center', bold: true, zebra: idx % 2 === 1 });
    styleDataCell(row.getCell(2), { bold: true, zebra: idx % 2 === 1 });
    styleDataCell(row.getCell(3), { zebra: idx % 2 === 1 });
    for (let c = 4; c <= 6; c++) row.getCell(c).border = THIN_BORDER;
  });

  // Generate Native .xlsx Buffer & Unduh
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = entityName.replace(/[^a-zA-Z0-9]/g, '_');
  a.href = url;
  a.download = `Kertas_Kerja_MR_${safeName}_${period}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ExcelJS menulis Date sebagai UTC, sedangkan Excel tidak mengenal zona waktu. Geser agar sel
// menampilkan jam lokal (mis. 19.30 WITA tidak tampil sebagai 11:30).
export const toExcelLocalDate = (date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * 60000);

const AUDIT_ACTION_BADGE = {
  Tambah: { fill: 'FFD1FAE5', font: 'FF065F46' },
  Ubah: { fill: 'FFE0F2FE', font: 'FF075985' },
  Hapus: { fill: 'FFFEE2E2', font: 'FF991B1B' },
};

export async function exportAuditLogToExcel(profile, entries = []) {
  const excelModule = await import('exceljs');
  const ExcelJS = excelModule.default?.Workbook ? excelModule.default : excelModule;
  const workbook = new ExcelJS.Workbook();
  const now = new Date();
  workbook.creator = 'MR Mandiri';
  workbook.created = now;
  workbook.modified = now;

  const entityName = profile?.entityName || 'Entitas';
  const period = profile?.period || String(now.getFullYear());
  const exportedAt = now.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
  const rows = buildAuditExportRows(entries);

  const ws = workbook.addWorksheet('Riwayat_Perubahan', {
    views: [{ state: 'frozen', ySplit: 4 }],
    pageSetup: {
      paperSize: 9,
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  applyTitleBanner(
    ws,
    9,
    `RIWAYAT PERUBAHAN RISIKO (AUDIT TRAIL) — ${entityName.toUpperCase()}`,
    `Periode: ${period}   |   Diekspor: ${exportedAt}   |   ${entries.length} Entri (${rows.length} Baris)`
  );

  ws.columns = [
    { width: 7 },  // 1. No
    { width: 18 }, // 2. Waktu
    { width: 26 }, // 3. Pengguna
    { width: 11 }, // 4. Aksi
    { width: 14 }, // 5. Kode Risiko
    { width: 36 }, // 6. Pernyataan Risiko
    { width: 24 }, // 7. Field
    { width: 32 }, // 8. Nilai Sebelum
    { width: 32 }, // 9. Nilai Sesudah
  ];

  const headerRow = ws.getRow(4);
  headerRow.values = [
    'No',
    'Waktu',
    'Pengguna',
    'Aksi',
    'Kode Risiko',
    'Pernyataan Risiko',
    'Field',
    'Nilai Sebelum',
    'Nilai Sesudah',
  ];
  styleTableHeaderRow(headerRow);
  ws.autoFilter = { from: 'A4', to: 'I4' };

  rows.forEach((r, idx) => {
    // Semua nilai teks ditulis sebagai string biasa (tidak pernah sebagai objek formula)
    const row = ws.addRow([
      r.no,
      r.time instanceof Date ? toExcelLocalDate(r.time) : '',
      String(r.user ?? ''),
      String(r.action ?? ''),
      String(r.riskCode ?? ''),
      String(r.statement ?? ''),
      String(r.field ?? ''),
      String(r.from ?? ''),
      String(r.to ?? ''),
    ]);

    const zebra = idx % 2 === 1;
    styleDataCell(row.getCell(1), { align: 'center', zebra });
    styleDataCell(row.getCell(2), { align: 'center', zebra });
    if (r.time instanceof Date) {
      row.getCell(2).numFmt = 'dd/mm/yyyy hh:mm';
    }
    styleDataCell(row.getCell(3), { align: 'left', zebra });
    const badge = AUDIT_ACTION_BADGE[r.action];
    if (badge) {
      applyBadgeStyle(row.getCell(4), badge.fill, badge.font);
    } else {
      styleDataCell(row.getCell(4), { align: 'center', zebra });
    }
    styleDataCell(row.getCell(5), { align: 'center', bold: true, zebra });
    styleDataCell(row.getCell(6), { align: 'left', zebra });
    styleDataCell(row.getCell(7), { align: 'left', bold: Boolean(r.field), zebra });
    styleDataCell(row.getCell(8), { align: 'left', zebra });
    styleDataCell(row.getCell(9), { align: 'left', zebra });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = entityName.replace(/[^a-zA-Z0-9]/g, '_');
  const today = now.toLocaleDateString('sv-SE');
  a.href = url;
  a.download = `Riwayat_Perubahan_Risiko_${safeName}_${today}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
