import React, { useEffect, useState } from 'react';
import { HardDrive, FolderOpen, RefreshCw, PowerOff, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useBusy } from '../../../hooks/useBusy';

function formatTimestamp(iso) {
  if (!iso) return '-';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function SecondaryBackupCard() {
  const api = typeof window !== 'undefined' ? window.electronAPI : null;
  const hasBackupApi = Boolean(api?.getSecondaryBackupConfig);

  const [config, setConfig] = useState({
    path: null,
    lastSuccessAt: null,
    lastError: null,
    lastErrorAt: null,
  });
  const [actionError, setActionError] = useState('');
  const [busy, runBusy] = useBusy();

  useEffect(() => {
    if (!hasBackupApi) return undefined;
    let active = true;
    const load = () => {
      api
        .getSecondaryBackupConfig()
        .then((data) => {
          if (active && data) setConfig(data);
        })
        .catch(() => {
          // abaikan error muat awal
        });
    };
    load();
    window.addEventListener('focus', load);
    return () => {
      active = false;
      window.removeEventListener('focus', load);
    };
  }, [hasBackupApi, api]);

  if (!hasBackupApi) return null;

  const handleChooseFolder = () =>
    runBusy(async () => {
      setActionError('');
      const res = await api.chooseSecondaryBackupFolder();
      if (res?.canceled) return;
      if (res?.success && res.config) {
        setConfig(res.config);
      } else {
        setActionError(res?.error || 'Gagal memilih folder backup kedua.');
      }
    });

  const handleBackupNow = () =>
    runBusy(async () => {
      setActionError('');
      const res = await api.runSecondaryBackupNow();
      if (res?.config) setConfig(res.config);
      if (!res?.success && res?.error) {
        setActionError(res.error);
      }
    });

  const handleDisable = () =>
    runBusy(async () => {
      setActionError('');
      const res = await api.setSecondaryBackupPath(null);
      if (res?.success && res.config) {
        setConfig(res.config);
      } else {
        setActionError(res?.error || 'Gagal menonaktifkan backup kedua.');
      }
    });

  return (
    <div className="lg:col-span-2 ui-card p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <HardDrive className="w-4 h-4 text-[var(--accent-emerald)] shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-[var(--text-primary)] text-sm">
              Backup ke Folder Kedua (Jaringan / OneDrive / Flashdisk)
            </h4>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Selain backup harian lokal, salinan harian akan ditulis ke{' '}
              <span className="font-mono text-[11px] text-[var(--text-primary)]">
                &lt;folder&gt;\MR Mandiri Backup\data-YYYY-MM-DD.json
              </span>{' '}
              (30 terbaru dipertahankan). Disimpan khusus untuk komputer ini.
            </p>
          </div>
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
            config.path
              ? 'bg-[var(--accent-emerald-bg)] text-[var(--accent-emerald)] border-emerald-500/25'
              : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
          }`}
        >
          {config.path ? 'Aktif' : 'Nonaktif'}
        </span>
      </div>

      {/* Path saat ini */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-medium text-[var(--text-secondary)]">
          Folder Tujuan Saat Ini
        </label>
        <input
          type="text"
          readOnly
          value={config.path || 'Belum diatur'}
          className="w-full px-3 py-2 text-xs font-mono ui-input"
        />
      </div>

      {actionError && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Tombol Aksi */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={handleChooseFolder}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium ${
            config.path ? 'ui-btn-secondary' : 'ui-btn-primary shadow-xs'
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>{busy ? 'Memproses…' : 'Pilih Folder'}</span>
        </button>

        <button
          type="button"
          disabled={busy || !config.path}
          onClick={handleBackupNow}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium ui-btn-primary shadow-xs disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{busy ? 'Memproses…' : 'Backup sekarang'}</span>
        </button>

        {config.path && (
          <button
            type="button"
            disabled={busy}
            onClick={handleDisable}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium ui-btn-secondary"
          >
            <PowerOff className="w-3.5 h-3.5 text-red-500" />
            <span>Nonaktifkan</span>
          </button>
        )}
      </div>

      {/* Status Backup Terakhir */}
      <div className="p-3.5 rounded-xl bg-[var(--bg-canvas)]/70 border border-[var(--border-subtle)] space-y-1.5 text-xs">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Status Backup Terakhir
        </div>
        {config.lastError ? (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-red-600 dark:text-red-400">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Gagal</span>
              {config.lastErrorAt && (
                <span className="font-mono text-[11px] font-normal text-[var(--text-secondary)] tabular-nums">
                  ({formatTimestamp(config.lastErrorAt)})
                </span>
              )}
            </div>
            <p className="text-[11px] text-red-600/90 dark:text-red-300">{config.lastError}</p>
            {config.lastSuccessAt && (
              <p className="text-[11px] text-[var(--text-secondary)] font-mono tabular-nums">
                Berhasil terakhir: {formatTimestamp(config.lastSuccessAt)}
              </p>
            )}
          </div>
        ) : config.lastSuccessAt ? (
          <div className="flex flex-wrap items-center gap-2 text-[var(--text-primary)]">
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-emerald)]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Berhasil
            </span>
            <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
              {formatTimestamp(config.lastSuccessAt)}
            </span>
          </div>
        ) : (
          <p className="text-[11px] text-[var(--text-secondary)]">
            Belum pernah menjalankan backup ke folder kedua.
          </p>
        )}
      </div>
    </div>
  );
}
