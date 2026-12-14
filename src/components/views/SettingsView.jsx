import React, { useState } from 'react';
import {
  Layers,
  Sliders,
  Tags,
  Settings,
  KeyRound,
  Trash2,
  RefreshCw,
  Users,
  X,
  RotateCcw,
  FolderPlus,
  UserPlus,
  AlertTriangle,
} from 'lucide-react';
import { APP_NAME, APP_VERSION, DEFAULT_UNITS, ROLE_META } from '../../constants/defaults';
import { formatRiskCode, getRiskLevel } from '../../utils/riskHelpers';

const SUB_TABS = [
  { id: 'matrix', label: 'Matriks & Level Risiko', icon: Layers },
  { id: 'scales', label: 'Skala Kemungkinan & Dampak', icon: Sliders },
  { id: 'master', label: 'Kategori, Unit & Kode', icon: Tags },
  { id: 'weights', label: 'Bobot Checklist & Data', icon: Settings },
  { id: 'users', label: 'Manajemen Pengguna', icon: KeyRound },
];

export default function SettingsView({
  settingsSubTab,
  onChangeSubTab,
  settings,
  risks,
  users,
  currentUser,
  onSelectPreset,
  onMatrixCellChange,
  onThresholdChange,
  onLevelLabelChange,
  onRiskAppetiteChange,
  onScaleChange,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
  onUpdateRiskCodeConfig,
  onApplyCodeFormatToAll,
  onAddUnit,
  onDeleteUnit,
  onChecklistWeightChange,
  onResetSettings,
  onStartNewEntity,
  onAddUser,
  onOpenResetPassword,
  onDeleteUser,
}) {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryCode, setNewCategoryCode] = useState('');
  const [newUnit, setNewUnit] = useState('');
  const [newUserForm, setNewUserForm] = useState({
    fullName: '',
    username: '',
    password: '',
    role: 'unit',
    unit: settings.units?.[0] || DEFAULT_UNITS[0],
  });

  const hasInvalidThresholds =
    settings.thresholds.lowMax >= settings.thresholds.mediumMax ||
    settings.thresholds.mediumMax >= settings.thresholds.highMax;

  const handleCategorySubmit = (e) => {
    e.preventDefault();
    const ok = onAddCategory(newCategoryName, newCategoryCode);
    if (ok) {
      setNewCategoryName('');
      setNewCategoryCode('');
    }
  };

  const handleUnitSubmit = (e) => {
    e.preventDefault();
    const ok = onAddUnit(newUnit);
    if (ok) setNewUnit('');
  };

  const handleUserSubmit = (e) => {
    e.preventDefault();
    const ok = onAddUser(newUserForm);
    if (ok) {
      setNewUserForm({
        fullName: '',
        username: '',
        password: '',
        role: 'unit',
        unit: settings.units?.[0] || 'Semua Unit',
      });
    }
  };

  const isElectronRuntime =
    typeof navigator !== 'undefined' &&
    navigator.userAgent.toLowerCase().includes('electron');

  return (
    <div className="space-y-5">
      {/* Sub-Tab Segmented Navigation + App Version Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)]">
          {SUB_TABS.map((st) => {
            const Icon = st.icon;
            const active = settingsSubTab === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onChangeSubTab(st.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    active ? 'text-[var(--accent-emerald)]' : 'text-[var(--text-secondary)]'
                  }`}
                />
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-emerald)]" />
          <span className="text-[var(--text-secondary)]">{APP_NAME}</span>
          <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
            v{APP_VERSION}
          </span>
        </div>
      </div>

      {/* SUB-TAB 1: MATRIKS & LEVEL RISIKO */}
      {settingsSubTab === 'matrix' && (
        <div className="ui-card p-6 space-y-6">
          <div>
            <h3 className="font-semibold text-[var(--text-primary)] text-sm">
              Pengaturan Matriks 5&times;5, Batas Level &amp; Selera Risiko
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Seluruh perubahan pada matriks dan batas level langsung memperbarui Heatmap dan Risk
              Register secara otomatis.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              {
                key: 'impact_weighted',
                title: 'Penitikberatan Dampak (BPKP/Kemenkeu)',
                desc: 'Asimetris 5×5 dengan bobot lebih berat pada sisi Dampak.',
              },
              {
                key: 'standard',
                title: 'Perkalian Standar (K × D)',
                desc: 'Simetris 1–25 (Kemungkinan dikali Dampak).',
              },
              {
                key: 'custom',
                title: 'Kustom Manual (25 Sel)',
                desc: 'Edit bebas angka skor pada tiap sel matriks di bawah ini.',
              },
            ].map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => onSelectPreset(p.key)}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  settings.preset === p.key
                    ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-bg)] ring-1 ring-[var(--accent-emerald)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <div className="font-semibold text-xs text-[var(--text-primary)]">{p.title}</div>
                <p className="text-[11px] text-[var(--text-secondary)] mt-1">{p.desc}</p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 overflow-x-auto">
              <div className="min-w-[380px]">
                <div className="grid grid-cols-6 gap-1.5 mb-1.5 text-center text-[11px] font-semibold text-[var(--text-secondary)]">
                  <div className="flex items-center justify-end pr-2 font-mono">K \ D</div>
                  {[1, 2, 3, 4, 5].map((imp) => (
                    <div key={imp} className="font-mono">
                      D{imp}
                    </div>
                  ))}
                </div>
                {[5, 4, 3, 2, 1].map((prob) => {
                  const pIdx = prob - 1;
                  return (
                    <div key={prob} className="grid grid-cols-6 gap-1.5 mb-1.5 items-center">
                      <div className="text-right pr-2 text-xs font-mono font-semibold text-[var(--text-secondary)]">
                        K{prob}
                      </div>
                      {[1, 2, 3, 4, 5].map((impact) => {
                        const iIdx = impact - 1;
                        const score = settings.matrix[pIdx][iIdx];
                        const lvl = getRiskLevel(
                          score,
                          settings.thresholds,
                          settings.levelLabels
                        );
                        return (
                          <input
                            key={`${prob}-${impact}`}
                            type="number"
                            min={1}
                            max={99}
                            value={score}
                            onChange={(e) => onMatrixCellChange(pIdx, iIdx, e.target.value)}
                            className={`w-full text-center font-mono font-bold text-sm py-2.5 rounded-lg border border-black/10 dark:border-white/10 outline-none focus:ring-2 focus:ring-[var(--text-primary)] tabular-nums ${lvl.cellBg}`}
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Panel Label & Batas Level + Risk Appetite */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4 space-y-4">
              <div>
                <h4 className="font-semibold text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-3">
                  Label &amp; Batas Level Risiko
                </h4>
                {hasInvalidThresholds && (
                  <div className="mb-3 p-2 rounded-lg bg-amber-500/12 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>Pastikan batas skor berurutan naik (Rendah &lt; Sedang &lt; Tinggi).</span>
                  </div>
                )}
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 shrink-0" />
                    <input
                      type="text"
                      value={settings.levelLabels.low}
                      onChange={(e) => onLevelLabelChange('low', e.target.value)}
                      className="flex-1 px-2 py-1 text-xs font-medium ui-input"
                    />
                    <span className="text-[11px] font-mono text-[var(--text-secondary)]">1–</span>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={settings.thresholds.lowMax}
                      onChange={(e) => onThresholdChange('lowMax', e.target.value)}
                      className="w-14 px-1.5 py-1 text-center font-mono font-semibold tabular-nums ui-input"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm bg-amber-300 shrink-0" />
                    <input
                      type="text"
                      value={settings.levelLabels.medium}
                      onChange={(e) => onLevelLabelChange('medium', e.target.value)}
                      className="flex-1 px-2 py-1 text-xs font-medium ui-input"
                    />
                    <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                      {settings.thresholds.lowMax + 1}–
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={settings.thresholds.mediumMax}
                      onChange={(e) => onThresholdChange('mediumMax', e.target.value)}
                      className="w-14 px-1.5 py-1 text-center font-mono font-semibold tabular-nums ui-input"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm bg-orange-400 shrink-0" />
                    <input
                      type="text"
                      value={settings.levelLabels.high}
                      onChange={(e) => onLevelLabelChange('high', e.target.value)}
                      className="flex-1 px-2 py-1 text-xs font-medium ui-input"
                    />
                    <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                      {settings.thresholds.mediumMax + 1}–
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={settings.thresholds.highMax}
                      onChange={(e) => onThresholdChange('highMax', e.target.value)}
                      className="w-14 px-1.5 py-1 text-center font-mono font-semibold tabular-nums ui-input"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm bg-red-500 shrink-0" />
                    <input
                      type="text"
                      value={settings.levelLabels.veryHigh}
                      onChange={(e) => onLevelLabelChange('veryHigh', e.target.value)}
                      className="flex-1 px-2 py-1 text-xs font-medium ui-input"
                    />
                    <span className="text-xs font-mono font-bold text-red-600 dark:text-red-400 px-1 tabular-nums">
                      &ge; {settings.thresholds.highMax + 1}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)]">
                <label className="block font-semibold text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                  Selera Risiko (Risk Appetite)
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[var(--text-secondary)]">
                    Wajib Mitigasi jika skor &ge;
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={settings.riskAppetite}
                    onChange={(e) => onRiskAppetiteChange(e.target.value)}
                    className="w-16 px-2 py-1 text-center font-mono font-bold text-sm tabular-nums ui-input"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: SKALA KEMUNGKINAN & DAMPAK */}
      {settingsSubTab === 'scales' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="ui-card p-5">
            <h4 className="font-semibold text-sm text-[var(--text-primary)] mb-1">
              Skala Kemungkinan (1–5)
            </h4>
            <p className="text-xs text-[var(--text-secondary)] mb-4">
              Label &amp; kriteria frekuensi/persentase ini tampil sebagai panduan di Risk Register.
            </p>
            <div className="space-y-2.5">
              {settings.probabilityScale.map((row) => (
                <div
                  key={row.level}
                  className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                      {row.level}
                    </span>
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) => onScaleChange('prob', row.level, 'label', e.target.value)}
                      className="flex-1 px-2.5 py-1 text-xs font-semibold ui-input"
                    />
                  </div>
                  <input
                    type="text"
                    value={row.desc}
                    onChange={(e) => onScaleChange('prob', row.level, 'desc', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs ui-input"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="ui-card p-5">
            <h4 className="font-semibold text-sm text-[var(--text-primary)] mb-1">
              Skala Dampak (1–5)
            </h4>
            <p className="text-xs text-[var(--text-secondary)] mb-4">
              Sesuaikan nominal kerugian keuangan (Rp), gangguan layanan, atau dampak reputasi.
            </p>
            <div className="space-y-2.5">
              {settings.impactScale.map((row) => (
                <div
                  key={row.level}
                  className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-[var(--accent-emerald)] text-white font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                      {row.level}
                    </span>
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) => onScaleChange('impact', row.level, 'label', e.target.value)}
                      className="flex-1 px-2.5 py-1 text-xs font-semibold ui-input"
                    />
                  </div>
                  <input
                    type="text"
                    value={row.desc}
                    onChange={(e) => onScaleChange('impact', row.level, 'desc', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs ui-input"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: KATEGORI, UNIT & KODE */}
      {settingsSubTab === 'master' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="ui-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Tags className="w-4 h-4 text-[var(--accent-emerald)]" />
              <div>
                <h4 className="font-semibold text-[var(--text-primary)] text-sm">
                  Manajemen Kategori Risiko &amp; Kode Singkatan
                </h4>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Kode singkatan (2–6 huruf kapital) dipakai otomatis pada Kode Risiko.
                </p>
              </div>
            </div>

            <form onSubmit={handleCategorySubmit} className="flex gap-2">
              <input
                type="text"
                placeholder="Nama kategori baru (misal: TI / Siber)..."
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs ui-input"
              />
              <input
                type="text"
                placeholder="Kode"
                maxLength={6}
                value={newCategoryCode}
                onChange={(e) =>
                  setNewCategoryCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                }
                className="w-20 px-2.5 py-1.5 text-xs font-mono font-bold uppercase text-center ui-input"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium ui-btn-primary shrink-0"
              >
                Tambah
              </button>
            </form>

            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-2 px-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <span className="col-span-7">Nama Kategori</span>
                <span className="col-span-3 text-center">Kode</span>
                <span className="col-span-2 text-center">Aksi</span>
              </div>
              {settings.categories.map((cat, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={cat.name}
                    onChange={(e) => onEditCategory(idx, 'name', e.target.value)}
                    className="col-span-7 px-3 py-1.5 text-xs font-medium ui-input"
                  />
                  <input
                    type="text"
                    maxLength={6}
                    value={cat.code}
                    onChange={(e) => onEditCategory(idx, 'code', e.target.value)}
                    className="col-span-3 px-2 py-1.5 text-xs font-mono font-bold uppercase text-center ui-input"
                  />
                  <div className="col-span-2 flex justify-center">
                    <button
                      type="button"
                      onClick={() => onDeleteCategory(idx)}
                      className="p-1.5 text-[var(--text-secondary)] hover:text-red-500 rounded-md hover:bg-red-500/10"
                      title="Hapus kategori"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-5">
            <div className="ui-card p-5 space-y-4">
              <h4 className="font-semibold text-[var(--text-primary)] text-sm">
                Format Penomoran Kode Risiko
              </h4>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Prefix Utama (opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="R"
                    value={settings.riskCodeConfig.prefix}
                    onChange={(e) => onUpdateRiskCodeConfig('prefix', e.target.value)}
                    className="w-full px-3 py-1.5 text-xs font-mono font-bold uppercase ui-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Pemisah (Separator)
                  </label>
                  <select
                    value={settings.riskCodeConfig.separator}
                    onChange={(e) => onUpdateRiskCodeConfig('separator', e.target.value)}
                    className="w-full px-3 py-1.5 text-xs font-medium ui-input"
                  >
                    <option value="-">Tanda Hubung ( - )</option>
                    <option value="/">Garis Miring ( / )</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.riskCodeConfig.includeCategoryCode}
                  onChange={(e) =>
                    onUpdateRiskCodeConfig('includeCategoryCode', e.target.checked)
                  }
                  className="w-4 h-4 rounded accent-[var(--accent-emerald)]"
                />
                <span className="text-xs font-medium text-[var(--text-primary)]">
                  Sertakan Kode Kategori dalam Kode Risiko
                </span>
              </label>

              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                  Mode Penomoran
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    {
                      id: 'per_category',
                      title: 'Urut Per Kategori',
                      desc: 'Tiap kategori mulai dari 01',
                    },
                    {
                      id: 'global',
                      title: 'Urut Global',
                      desc: 'Nomor urut berlanjut 01, 02, 03',
                    },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onUpdateRiskCodeConfig('numberingMode', m.id)}
                      className={`p-2.5 rounded-lg border text-left text-xs transition-colors ${
                        settings.riskCodeConfig.numberingMode === m.id
                          ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-bg)] text-[var(--text-primary)] font-semibold'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      <div>{m.title}</div>
                      <div className="text-[10px] font-normal opacity-75 mt-0.5">{m.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Preview */}
              <div className="p-3 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-1.5">
                <span className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-semibold">
                  Pratinjau Kode Risiko
                </span>
                <div className="flex flex-wrap gap-2">
                  {settings.categories.slice(0, 3).map((cat, idx) => (
                    <span
                      key={cat.name}
                      className="px-2 py-0.5 rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-mono font-semibold whitespace-nowrap"
                    >
                      {formatRiskCode(
                        settings.riskCodeConfig,
                        cat.code,
                        settings.riskCodeConfig.numberingMode === 'per_category' ? 1 : idx + 1
                      )}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={onApplyCodeFormatToAll}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium ui-btn-primary shadow-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Terapkan Format ke Semua Risiko Eksisting ({risks.length})
              </button>
            </div>

            <div className="ui-card p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[var(--accent-emerald)]" />
                <h4 className="font-semibold text-[var(--text-primary)] text-sm">
                  Daftar Unit Kerja / PIC
                </h4>
              </div>
              <form onSubmit={handleUnitSubmit} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Nama unit / bagian baru..."
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs ui-input"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium ui-btn-primary shrink-0"
                >
                  Tambah
                </button>
              </form>
              <div className="flex flex-wrap gap-2">
                {settings.units.map((u, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] text-xs font-medium border border-[var(--border-subtle)]"
                  >
                    {u}
                    <button
                      type="button"
                      onClick={() => onDeleteUnit(idx)}
                      className="text-[var(--text-secondary)] hover:text-red-500"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: BOBOT CHECKLIST & DATA */}
      {settingsSubTab === 'weights' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="ui-card p-6 space-y-4">
            <h4 className="font-semibold text-[var(--text-primary)] text-sm">
              Bobot Nilai Status Checklist (%)
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">
              Menentukan persentase skor kesiapan infrastruktur di Dasbor dan Checklist Tata Kelola.
            </p>
            <div className="space-y-2.5">
              {['Ada', 'Proses', 'Belum Ada'].map((st) => (
                <div
                  key={st}
                  className="flex items-center justify-between p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70"
                >
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Status &quot;{st}&quot;
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={settings.checklistWeights[st]}
                      onChange={(e) => onChecklistWeightChange(st, e.target.value)}
                      className="w-20 px-2.5 py-1 text-center text-sm font-mono font-semibold tabular-nums ui-input"
                    />
                    <span className="text-xs font-mono text-[var(--text-secondary)]">%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="ui-card p-6 space-y-4">
            <h4 className="font-semibold text-[var(--text-primary)] text-sm">
              Manajemen Parameter &amp; Entitas
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">
              Gunakan opsi di bawah untuk mengembalikan parameter ke setelan pabrik atau memulai
              evaluasi entitas baru dengan parameter kustom Anda.
            </p>

            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={onResetSettings}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium ui-btn-secondary"
              >
                <RotateCcw className="w-4 h-4 text-[var(--text-secondary)]" />
                Reset Parameter ke Default
              </button>

              <button
                type="button"
                onClick={onStartNewEntity}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 text-white hover:bg-amber-700 text-xs font-medium transition-colors shadow-xs"
              >
                <FolderPlus className="w-4 h-4" />
                Mulai Entitas Baru (Kosongkan Data Risiko &amp; Checklist, Pertahankan Parameter)
              </button>
            </div>
          </div>

          {/* Informasi Versi Aplikasi */}
          <div className="lg:col-span-2 ui-card p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-[var(--text-primary)] text-sm">
                Informasi &amp; Versi Aplikasi
              </h4>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent-emerald-bg)] text-[var(--accent-emerald)] border border-emerald-500/25 text-[11px] font-mono font-semibold tabular-nums">
                v{APP_VERSION}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
              <div className="p-3 rounded-lg bg-[var(--bg-canvas)]/70 border border-[var(--border-subtle)]">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Nama Aplikasi
                </div>
                <div className="text-xs font-semibold text-[var(--text-primary)] mt-1">
                  {APP_NAME}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-canvas)]/70 border border-[var(--border-subtle)]">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Versi Rilis
                </div>
                <div className="text-xs font-mono font-semibold text-[var(--text-primary)] mt-1 tabular-nums">
                  v{APP_VERSION}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-canvas)]/70 border border-[var(--border-subtle)]">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Mode Penyimpanan
                </div>
                <div className="text-xs font-semibold text-[var(--accent-emerald)] mt-1">
                  100% Offline Lokal
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-canvas)]/70 border border-[var(--border-subtle)]">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Lingkungan
                </div>
                <div className="text-xs font-semibold text-[var(--text-primary)] mt-1">
                  {isElectronRuntime ? 'Desktop Electron' : 'Web Browser'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 5: MANAJEMEN PENGGUNA */}
      {settingsSubTab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="ui-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[var(--accent-emerald)]" />
              <h4 className="font-semibold text-[var(--text-primary)] text-sm">
                Tambah Akun Pengguna
              </h4>
            </div>
            <form onSubmit={handleUserSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Budi Santoso"
                  value={newUserForm.fullName}
                  onChange={(e) => setNewUserForm({ ...newUserForm, fullName: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs ui-input"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  Username (tanpa spasi)
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: unit_keu"
                  value={newUserForm.username}
                  onChange={(e) =>
                    setNewUserForm({
                      ...newUserForm,
                      username: e.target.value.replace(/\s+/g, ''),
                    })
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono ui-input"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  Password Awal (min. 4 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  placeholder="Masukkan password..."
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs ui-input"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  Peran / Hak Akses
                </label>
                <select
                  value={newUserForm.role}
                  onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs ui-input"
                >
                  <option value="admin">Admin / Koordinator MR</option>
                  <option value="unit">Unit Kerja / Operator</option>
                  <option value="reviewer">Pengawas / SPI / Pembina (Reviewer)</option>
                </select>
                <p className="text-[10px] text-[var(--text-secondary)] mt-1">
                  {ROLE_META[newUserForm.role]?.desc}
                </p>
              </div>

              {newUserForm.role === 'unit' && (
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Batasi Akses ke Unit Kerja
                  </label>
                  <select
                    value={newUserForm.unit}
                    onChange={(e) => setNewUserForm({ ...newUserForm, unit: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs ui-input"
                  >
                    <option value="Semua Unit">Semua Unit (Tidak Dibatasi)</option>
                    {settings.units.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2 text-xs font-medium ui-btn-primary shadow-xs"
              >
                Simpan Akun Baru
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 ui-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-[var(--text-primary)] text-sm tabular-nums">
                Daftar Akun Terdaftar ({users.length})
              </h4>
              <span className="text-[11px] text-[var(--text-secondary)]">
                Password disimpan dalam format hash lokal
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[var(--bg-canvas)] text-[var(--text-secondary)] uppercase text-[11px] font-semibold tracking-wider border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="py-2.5 px-3">Pengguna</th>
                    <th className="py-2.5 px-3">Peran</th>
                    <th className="py-2.5 px-3">Unit Kerja</th>
                    <th className="py-2.5 px-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {users.map((u) => {
                    const meta = ROLE_META[u.role] || ROLE_META.unit;
                    return (
                      <tr key={u.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                            <span>{u.fullName}</span>
                            {u.id === currentUser.id && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--primary)] text-[var(--primary-foreground)] text-[9px] font-medium">
                                Anda
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                            @{u.username}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${meta.badgeClass}`}
                          >
                            {meta.short}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-[var(--text-secondary)]">
                          {u.unit || '-'}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenResetPassword(u)}
                              title="Ubah / Reset Password"
                              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-md hover:bg-[var(--bg-subtle)]"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>
                            {u.id !== currentUser.id && (
                              <button
                                type="button"
                                onClick={() => onDeleteUser(u)}
                                title="Hapus Akun"
                                className="p-1.5 text-[var(--text-secondary)] hover:text-red-500 rounded-md hover:bg-red-500/10"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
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
  );
}
