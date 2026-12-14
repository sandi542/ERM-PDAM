import {
  DEFAULT_CATEGORIES,
  DEFAULT_RISK_CODE_CONFIG,
  DEFAULT_SETTINGS,
  createDefaultSettings,
} from '../constants/defaults';

export function generateCategoryCodeFromName(name) {
  const cleaned = String(name || '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, '')
    .trim();
  if (!cleaned) return 'UMM';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return words
      .map((w) => w[0])
      .join('')
      .slice(0, 4);
  }
  return cleaned.slice(0, 3);
}

export function normalizeCategories(rawCategories) {
  if (!Array.isArray(rawCategories) || rawCategories.length === 0) {
    return DEFAULT_CATEGORIES.map((c) => ({ ...c }));
  }
  return rawCategories.map((item) => {
    if (typeof item === 'string') {
      const matched = DEFAULT_CATEGORIES.find(
        (d) => d.name.toLowerCase() === item.toLowerCase()
      );
      return {
        name: item,
        code: matched ? matched.code : generateCategoryCodeFromName(item),
      };
    }
    const name = String(item?.name || 'Umum').trim();
    const code = String(item?.code || generateCategoryCodeFromName(name))
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
    return { name, code: code || 'UMM' };
  });
}

export function normalizeSettings(rawSettings) {
  if (!rawSettings) return createDefaultSettings();
  const base = createDefaultSettings();
  const legacyPrefix =
    typeof rawSettings.riskCodePrefix === 'string'
      ? rawSettings.riskCodePrefix.replace(/[-/]+$/, '')
      : DEFAULT_RISK_CODE_CONFIG.prefix;

  return {
    ...base,
    ...rawSettings,
    categories: normalizeCategories(rawSettings.categories),
    riskCodeConfig: {
      ...DEFAULT_RISK_CODE_CONFIG,
      prefix: legacyPrefix,
      ...(rawSettings.riskCodeConfig || {}),
    },
    checklistWeights: {
      ...base.checklistWeights,
      ...(rawSettings.checklistWeights || {}),
    },
  };
}

export function formatRiskCode(config, categoryCode, number) {
  const sep = config?.separator === '/' ? '/' : '-';
  const parts = [];
  const prefix = String(config?.prefix || '').trim().toUpperCase();
  if (prefix) parts.push(prefix);
  if (config?.includeCategoryCode && categoryCode) {
    parts.push(String(categoryCode).trim().toUpperCase());
  }
  parts.push(String(number).padStart(2, '0'));
  return parts.join(sep);
}

export function getCategoryCode(categories, categoryName) {
  const found = (categories || []).find(
    (c) => c.name.toLowerCase() === String(categoryName || '').toLowerCase()
  );
  return found ? found.code : generateCategoryCodeFromName(categoryName);
}

export function generateNextRiskCode(risks, settings, categoryName, excludeId = null) {
  const cfg = settings.riskCodeConfig || DEFAULT_RISK_CODE_CONFIG;
  const catCode = getCategoryCode(settings.categories, categoryName);
  const relevantRisks = risks.filter((r) => {
    if (excludeId && r.id === excludeId) return false;
    if (cfg.numberingMode === 'per_category') {
      return r.category === categoryName;
    }
    return true;
  });

  const nums = relevantRisks
    .map((r) => {
      const matches = String(r.code || '').match(/(\d+)(?!.*\d)/);
      return matches ? parseInt(matches[1], 10) : 0;
    })
    .filter((n) => !isNaN(n));

  const maxNum = nums.length > 0 ? Math.max(...nums) : 0;
  return formatRiskCode(cfg, catCode, maxNum + 1);
}

export function getMatrixScore(matrix, prob, impact) {
  const pIdx = Math.max(0, Math.min(4, Number(prob) - 1));
  const iIdx = Math.max(0, Math.min(4, Number(impact) - 1));
  const val = matrix?.[pIdx]?.[iIdx];
  return typeof val === 'number' && !isNaN(val) ? val : prob * impact;
}

export function getRiskLevel(score, thresholds, levelLabels) {
  const lowMax = Number(thresholds?.lowMax ?? 5);
  const mediumMax = Number(thresholds?.mediumMax ?? 11);
  const highMax = Number(thresholds?.highMax ?? 15);
  const labels = levelLabels || DEFAULT_SETTINGS.levelLabels;

  if (score > highMax) {
    return {
      key: 'veryHigh',
      label: labels.veryHigh || 'Sangat Tinggi',
      badgeClass:
        'bg-red-500/12 text-red-700 border-red-500/30 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/35',
      cellBg:
        'bg-red-500/85 hover:bg-red-600/90 text-white dark:bg-red-500/75 dark:hover:bg-red-500/90 dark:text-white',
    };
  }
  if (score > mediumMax) {
    return {
      key: 'high',
      label: labels.high || 'Tinggi',
      badgeClass:
        'bg-orange-500/12 text-orange-700 border-orange-500/30 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/35',
      cellBg:
        'bg-orange-400/90 hover:bg-orange-500/90 text-white dark:bg-orange-500/65 dark:hover:bg-orange-500/80 dark:text-white',
    };
  }
  if (score > lowMax) {
    return {
      key: 'medium',
      label: labels.medium || 'Sedang',
      badgeClass:
        'bg-amber-500/15 text-amber-800 border-amber-500/35 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/35',
      cellBg:
        'bg-amber-300/90 hover:bg-amber-400/90 text-zinc-900 dark:bg-amber-400/65 dark:hover:bg-amber-400/80 dark:text-zinc-950',
    };
  }
  return {
    key: 'low',
    label: labels.low || 'Rendah',
    badgeClass:
      'bg-emerald-500/12 text-emerald-700 border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/35',
    cellBg:
      'bg-emerald-400/85 hover:bg-emerald-500/90 text-zinc-900 dark:bg-emerald-500/55 dark:hover:bg-emerald-500/75 dark:text-emerald-50',
  };
}

export function getDeadlineStatus(deadline, rtpStatus) {
  if (rtpStatus === 'Selesai') {
    return {
      key: 'done',
      label: 'Tuntas',
      daysDiff: null,
      badgeClass:
        'bg-emerald-500/12 text-emerald-700 border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/35',
    };
  }
  if (!deadline) {
    return {
      key: 'none',
      label: 'Tanpa Tenggat',
      daysDiff: null,
      badgeClass: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
    };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${deadline}T00:00:00`);
  if (isNaN(due.getTime())) {
    return {
      key: 'none',
      label: '-',
      daysDiff: null,
      badgeClass: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
    };
  }
  const daysDiff = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (daysDiff < 0) {
    return {
      key: 'overdue',
      label: `Terlambat ${Math.abs(daysDiff)} hr`,
      daysDiff,
      badgeClass:
        'bg-red-500/12 text-red-700 border-red-500/30 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/35',
    };
  }
  if (daysDiff <= 30) {
    return {
      key: 'due_soon',
      label: daysDiff === 0 ? 'Jatuh Tempo Hari Ini' : `H-${daysDiff} hari`,
      daysDiff,
      badgeClass:
        'bg-amber-500/15 text-amber-800 border-amber-500/35 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/35',
    };
  }
  return {
    key: 'ontrack',
    label: 'Sesuai Jadwal',
    daysDiff,
    badgeClass: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
  };
}

export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatPrintTimestamp(date = new Date()) {
  try {
    const tanggal = date.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const jam = date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    return `${tanggal}, pukul ${jam}`;
  } catch {
    return date.toISOString();
  }
}

export function groupRisksByCell(risks, mode) {
  const map = new Map();
  for (const r of risks) {
    const prob =
      mode === 'inherent'
        ? r.inherentProb
        : mode === 'residual'
        ? r.residualProb
        : r.actualResidualProb;
    const impact =
      mode === 'inherent'
        ? r.inherentImpact
        : mode === 'residual'
        ? r.residualImpact
        : r.actualResidualImpact;
    if (!prob || !impact) continue;
    const key = `${prob}-${impact}`;
    const list = map.get(key);
    if (list) list.push(r);
    else map.set(key, [r]);
  }
  return map;
}
