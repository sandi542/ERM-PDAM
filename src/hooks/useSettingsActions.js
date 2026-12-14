import {
  MATRIX_PRESETS,
  DEFAULT_CHECKLISTS,
  DEFAULT_RISK_CODE_CONFIG,
  createDefaultSettings,
} from '../constants/defaults';
import {
  generateCategoryCodeFromName,
  formatRiskCode,
  getCategoryCode,
} from '../utils/riskHelpers';

// Profil (sasaran strategis) dan Pengaturan Parameter
export function useSettingsActions({
  settings,
  setSettings,
  risks,
  setRisks,
  setProfile,
  setChecklists,
  resetPdfOptions,
  showToast,
  setConfirmDialog,
}) {
  const handleAddObjective = (val) => {
    setProfile((prev) => ({
      ...prev,
      strategicObjectives: [...(prev.strategicObjectives || []), val],
    }));
    showToast('Sasaran strategis ditambahkan.');
  };

  const handleDeleteObjective = (idx) => {
    setProfile((prev) => ({
      ...prev,
      strategicObjectives: (prev.strategicObjectives || []).filter((_, i) => i !== idx),
    }));
    showToast('Sasaran strategis dihapus.');
  };

  const handleSelectPreset = (presetKey) => {
    if (presetKey === 'custom') {
      setSettings((prev) => ({ ...prev, preset: 'custom' }));
      showToast('Mode Kustom Manual aktif. Silakan ubah angka langsung di sel matriks.');
      return;
    }
    const preset = MATRIX_PRESETS[presetKey];
    if (!preset) return;
    setSettings((prev) => ({
      ...prev,
      preset: presetKey,
      matrix: preset.matrix.map((row) => [...row]),
      thresholds: { ...preset.thresholds },
      riskAppetite: preset.riskAppetite,
    }));
    showToast(`Model matriks diubah ke: ${preset.name}`);
  };

  const handleMatrixCellChange = (pIdx, iIdx, rawVal) => {
    const num = Math.max(1, Math.min(99, parseInt(rawVal, 10) || 1));
    setSettings((prev) => ({
      ...prev,
      preset: 'custom',
      matrix: prev.matrix.map((row, r) =>
        r === pIdx ? row.map((val, c) => (c === iIdx ? num : val)) : [...row]
      ),
    }));
  };

  const handleThresholdChange = (field, rawVal) => {
    const num = Math.max(1, Math.min(99, parseInt(rawVal, 10) || 1));
    setSettings((prev) => ({
      ...prev,
      thresholds: { ...prev.thresholds, [field]: num },
    }));
  };

  const handleLevelLabelChange = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      levelLabels: { ...prev.levelLabels, [field]: value },
    }));
  };

  const handleRiskAppetiteChange = (rawVal) => {
    setSettings((prev) => ({
      ...prev,
      riskAppetite: Math.max(1, parseInt(rawVal, 10) || 1),
    }));
  };

  const handleScaleChange = (type, level, field, value) => {
    const key = type === 'prob' ? 'probabilityScale' : 'impactScale';
    setSettings((prev) => ({
      ...prev,
      [key]: prev[key].map((item) => (item.level === level ? { ...item, [field]: value } : item)),
    }));
  };

  const handleAddCategory = (rawName, rawCode) => {
    const name = rawName.trim();
    if (!name) return false;
    if (settings.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      showToast('Kategori tersebut sudah ada.', 'error');
      return false;
    }
    const code = (rawCode.trim() || generateCategoryCodeFromName(name))
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
    setSettings((prev) => ({
      ...prev,
      categories: [...prev.categories, { name, code: code || 'UMM' }],
    }));
    showToast(`Kategori "${name} (${code || 'UMM'})" ditambahkan.`);
    return true;
  };

  const handleEditCategory = (idx, field, value) => {
    setSettings((prev) => ({
      ...prev,
      categories: prev.categories.map((c, i) => {
        if (i !== idx) return c;
        if (field === 'code') {
          return { ...c, code: value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) };
        }
        return { ...c, name: value };
      }),
    }));
  };

  const handleDeleteCategory = (idx) => {
    if (settings.categories.length <= 1) {
      showToast('Minimal harus ada 1 kategori risiko.', 'error');
      return;
    }
    setSettings((prev) => ({
      ...prev,
      categories: prev.categories.filter((_, i) => i !== idx),
    }));
    showToast('Kategori risiko dihapus.');
  };

  const handleUpdateRiskCodeConfig = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      riskCodeConfig: {
        ...(prev.riskCodeConfig || DEFAULT_RISK_CODE_CONFIG),
        [field]:
          field === 'prefix' ? value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) : value,
      },
    }));
  };

  const handleApplyCodeFormatToAll = () => {
    if (risks.length === 0) {
      showToast('Belum ada data risiko untuk diperbarui.', 'error');
      return;
    }
    setConfirmDialog({
      title: 'Terapkan Format Kode ke Semua Risiko?',
      message: `Seluruh ${risks.length} kode risiko di Risk Register akan diperbarui secara otomatis mengikuti format penomoran terbaru (${
        settings.riskCodeConfig.numberingMode === 'per_category'
          ? 'Urut Per Kategori'
          : 'Urut Global'
      }).`,
      confirmLabel: 'Ya, Perbarui Semua Kode',
      onConfirm: () => {
        const cfg = settings.riskCodeConfig || DEFAULT_RISK_CODE_CONFIG;
        const perCategoryCounter = {};
        let globalCounter = 0;

        const updated = risks.map((r) => {
          const catCode = getCategoryCode(settings.categories, r.category);
          let nextNum;
          if (cfg.numberingMode === 'per_category') {
            perCategoryCounter[catCode] = (perCategoryCounter[catCode] || 0) + 1;
            nextNum = perCategoryCounter[catCode];
          } else {
            globalCounter += 1;
            nextNum = globalCounter;
          }
          return { ...r, code: formatRiskCode(cfg, catCode, nextNum) };
        });

        setRisks(updated);
        setConfirmDialog(null);
        showToast(`Berhasil memperbarui ${updated.length} kode risiko sesuai format terbaru.`);
      },
    });
  };

  const handleAddUnit = (rawVal) => {
    const val = rawVal.trim();
    if (!val) return false;
    if (settings.units.includes(val)) {
      showToast('Unit / PIC tersebut sudah ada.', 'error');
      return false;
    }
    setSettings((prev) => ({ ...prev, units: [...prev.units, val] }));
    showToast(`Unit/PIC "${val}" ditambahkan.`);
    return true;
  };

  const handleDeleteUnit = (idx) => {
    setSettings((prev) => ({
      ...prev,
      units: prev.units.filter((_, i) => i !== idx),
    }));
    showToast('Unit/PIC dihapus.');
  };

  const handleChecklistWeightChange = (status, rawVal) => {
    setSettings((prev) => ({
      ...prev,
      checklistWeights: {
        ...prev.checklistWeights,
        [status]: Math.max(0, Math.min(100, parseInt(rawVal, 10) || 0)),
      },
    }));
  };

  const handleResetSettings = () => {
    setConfirmDialog({
      title: 'Reset Parameter ke Default?',
      message:
        'Matriks 5×5, batas level, skala kemungkinan/dampak, kategori, unit, prefix kode, dan bobot checklist akan dikembalikan ke pengaturan awal. Data risiko & checklist Anda tetap aman.',
      confirmLabel: 'Ya, Reset Parameter',
      onConfirm: () => {
        setSettings(createDefaultSettings());
        setConfirmDialog(null);
        showToast('Seluruh parameter dikembalikan ke pengaturan default.');
      },
    });
  };

  const handleStartNewEntity = () => {
    setConfirmDialog({
      title: 'Mulai Entitas Baru?',
      message:
        'Data Risiko dan Checklist saat ini akan dikosongkan untuk memulai evaluasi entitas baru, sedangkan seluruh Pengaturan Parameter (matriks, skala, kategori, unit, bobot) tetap dipertahankan.',
      confirmLabel: 'Kosongkan Data & Mulai Baru',
      onConfirm: () => {
        const year = String(new Date().getFullYear());
        setProfile({
          entityName: 'Entitas Baru',
          period: year,
          picName: '',
          strategicObjectives: [],
        });
        setRisks([]);
        setChecklists(
          DEFAULT_CHECKLISTS.map((c) => ({
            ...c,
            status: 'Belum Ada',
            docReference: '',
            notes: '',
          }))
        );
        resetPdfOptions(year);
        setConfirmDialog(null);
        showToast('Siap memulai entitas baru dengan parameter Anda.');
      },
    });
  };

  return {
    handleAddObjective,
    handleDeleteObjective,
    handleSelectPreset,
    handleMatrixCellChange,
    handleThresholdChange,
    handleLevelLabelChange,
    handleRiskAppetiteChange,
    handleScaleChange,
    handleAddCategory,
    handleEditCategory,
    handleDeleteCategory,
    handleUpdateRiskCodeConfig,
    handleApplyCodeFormatToAll,
    handleAddUnit,
    handleDeleteUnit,
    handleChecklistWeightChange,
    handleResetSettings,
    handleStartNewEntity,
  };
}
