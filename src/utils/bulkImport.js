import { DEFAULT_RISK_CODE_CONFIG } from '../constants/defaults';
import { formatRiskCode, getCategoryCode } from './riskHelpers';

export function clampScale1To5(raw, fallback = 3) {
  const num = parseInt(String(raw ?? '').trim(), 10);
  if (isNaN(num)) return fallback;
  return Math.max(1, Math.min(5, num));
}

// Parser CSV / TSV (mendukung copy-paste langsung dari Excel & file CSV koma/titik koma)
export function parseDelimitedText(rawText) {
  const text = String(rawText || '').replace(/^\uFEFF/, '').trim();
  if (!text) return [];

  const firstLine = text.split(/\r?\n/)[0] || '';
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;

  let delimiter = '\t';
  if (tabCount === 0) {
    delimiter = semiCount > commaCount ? ';' : ',';
  }

  const rows = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const nextCh = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && nextCh === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\r' && nextCh === '\n') {
      currentRow.push(currentField.trim());
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField.trim());
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    rows.push(currentRow);
  }

  return rows.filter((row) => row.some((cell) => cell !== ''));
}

export function parseBulkRiskRows({
  rawText,
  hasHeader,
  settings,
  profile,
  existingRisks,
  isUnitRole,
  currentUser,
}) {
  const rawRows = parseDelimitedText(rawText);
  if (rawRows.length === 0) return [];

  const dataRows = hasHeader ? rawRows.slice(1) : rawRows;
  if (dataRows.length === 0) return [];

  const cfg = settings.riskCodeConfig || DEFAULT_RISK_CODE_CONFIG;
  const defaultCat = settings.categories?.[0]?.name || 'Operasional';
  const isLockedUnit =
    isUnitRole && currentUser?.unit && currentUser.unit !== 'Semua Unit';

  const perCatMax = {};
  let globalMax = 0;
  existingRisks.forEach((r) => {
    const matches = String(r.code || '').match(/(\d+)(?!.*\d)/);
    const num = matches ? parseInt(matches[1], 10) : 0;
    if (!isNaN(num)) {
      globalMax = Math.max(globalMax, num);
      const cCode = getCategoryCode(settings.categories, r.category);
      perCatMax[cCode] = Math.max(perCatMax[cCode] || 0, num);
    }
  });

  return dataRows.map((cols, idx) => {
    const rawCode = cols[0] || '';
    const rawCat = cols[1] || '';
    const objective = cols[2] || profile.strategicObjectives?.[0] || '';
    const statement = cols[3] || '';
    const cause = cols[4] || '';
    const impact = cols[5] || '';
    const inherentProb = clampScale1To5(cols[6], 3);
    const inherentImpact = clampScale1To5(cols[7], 3);
    const existingControl = cols[8] || '';
    const rtp = cols[9] || '';
    const rawPic = cols[10] || '';
    const deadline = cols[11] || `${profile.period}-12-31`;
    const residualProb = clampScale1To5(cols[12], Math.max(1, inherentProb - 1));
    const residualImpact = clampScale1To5(cols[13], Math.max(1, inherentImpact - 1));

    const matchedCat = (settings.categories || []).find(
      (c) =>
        c.name.toLowerCase() === rawCat.toLowerCase() ||
        c.code.toLowerCase() === rawCat.toLowerCase()
    );
    const category = matchedCat ? matchedCat.name : defaultCat;
    const catCode = getCategoryCode(settings.categories, category);

    let code = rawCode.trim();
    if (!code) {
      if (cfg.numberingMode === 'per_category') {
        perCatMax[catCode] = (perCatMax[catCode] || 0) + 1;
        code = formatRiskCode(cfg, catCode, perCatMax[catCode]);
      } else {
        globalMax += 1;
        code = formatRiskCode(cfg, catCode, globalMax);
      }
    }

    const pic = isLockedUnit ? currentUser.unit : rawPic || settings.units?.[0] || '';

    const errors = [];
    const warnings = [];
    if (!statement.trim()) errors.push('Pernyataan risiko kosong');
    if (rawCat && !matchedCat) warnings.push(`Kategori "${rawCat}" disesuaikan ke ${category}`);

    return {
      rowIdx: idx,
      valid: errors.length === 0,
      errors,
      warnings,
      data: {
        code,
        category,
        objective,
        statement,
        cause,
        impact,
        inherentProb,
        inherentImpact,
        existingControl,
        rtp,
        pic,
        deadline,
        residualProb,
        residualImpact,
        rtpStatus: 'Belum Jalan',
        rtpEvidence: '',
        reviewNotes: '',
      },
    };
  });
}

export function downloadBulkRiskTemplateCsv(profile, settings) {
  const headers = [
    'Kode (Opsional)',
    'Kategori',
    'Sasaran / Tujuan',
    'Pernyataan Risiko*',
    'Penyebab',
    'Dampak',
    'K Inheren (1-5)',
    'D Inheren (1-5)',
    'Pengendalian Eksisting',
    'Rencana Mitigasi (RTP)',
    'PIC / Unit',
    'Tenggat (YYYY-MM-DD)',
    'K Residual (1-5)',
    'D Residual (1-5)',
  ];

  const cat1 = settings.categories?.[0]?.name || 'Operasional';
  const cat2 = settings.categories?.[1]?.name || 'Keuangan';
  const unit1 = settings.units?.[0] || 'Bagian Operasional/Teknis';
  const unit2 = settings.units?.[1] || 'Bagian Keuangan';
  const year = profile.period || String(new Date().getFullYear());

  const sampleRows = [
    [
      '',
      cat1,
      profile.strategicObjectives?.[0] || 'Menjaga kelancaran layanan utama',
      'Gangguan operasional akibat keterlambatan pemeliharaan peralatan utama',
      'Jadwal perawatan preventif belum terdokumentasi secara rutin',
      'Penurunan kualitas layanan dan keluhan pengguna',
      '4',
      '4',
      'Perbaikan dilakukan saat terjadi kerusakan',
      'Menyusun jadwal pemeliharaan preventif berkala dan kartu kontrol alat',
      unit1,
      `${year}-09-30`,
      '2',
      '3',
    ],
    [
      '',
      cat2,
      profile.strategicObjectives?.[1] || 'Meningkatkan akuntabilitas pengelolaan keuangan',
      'Keterlambatan pelaporan pertanggungjawaban biaya operasional',
      'Rekapitulasi bukti transaksi masih dilakukan manual di akhir bulan',
      'Hambatan pencairan anggaran periode berikutnya',
      '3',
      '3',
      'Verifikasi berkas di akhir bulan oleh bagian keuangan',
      'Penerapan checklist mingguan dan digitalisasi arsip bukti transaksi',
      unit2,
      `${year}-08-31`,
      '2',
      '2',
    ],
  ];

  const csvEscape = (v) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const csvContent =
    '\uFEFF' +
    [headers, ...sampleRows].map((row) => row.map(csvEscape).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Template_Bulk_Risk_Register_${year}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
