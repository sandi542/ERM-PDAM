import React from 'react';
import { RotateCcw, FolderPlus } from 'lucide-react';
import { APP_NAME, APP_VERSION } from '../../../constants/defaults';
import SecondaryBackupCard from './SecondaryBackupCard';

export default function WeightsTab({
  settings,
  onChecklistWeightChange,
  onResetSettings,
  onStartNewEntity,
}) {
  const isElectronRuntime =
    typeof navigator !== 'undefined' &&
    navigator.userAgent.toLowerCase().includes('electron');

  return (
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

      {/* Backup ke Folder Kedua (khusus Electron) */}
      <SecondaryBackupCard />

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
  );
}
