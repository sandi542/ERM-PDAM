import React, { useState } from 'react';
import { Tags, Trash2, RefreshCw, Users, X } from 'lucide-react';
import { formatRiskCode } from '../../../utils/riskHelpers';

export default function MasterDataTab({
  settings,
  risks,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
  onUpdateRiskCodeConfig,
  onApplyCodeFormatToAll,
  onAddUnit,
  onDeleteUnit,
}) {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryCode, setNewCategoryCode] = useState('');
  const [newUnit, setNewUnit] = useState('');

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

  return (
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
  );
}
