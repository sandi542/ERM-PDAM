import React, { useMemo, useState } from 'react';
import { FileDown, History, X } from 'lucide-react';
import { AUDIT_FIELD_LABELS } from '../../utils/auditLog';
import { exportAuditLogToExcel } from '../../utils/excelExport';
import { useBusy } from '../../hooks/useBusy';

const MAX_SHOWN = 300;
const ACTION_META = {
  tambah: { label: 'Tambah', className: 'text-emerald-700 dark:text-emerald-300' },
  ubah: { label: 'Ubah', className: 'text-sky-700 dark:text-sky-300' },
  hapus: { label: 'Hapus', className: 'text-red-600 dark:text-red-300' },
};

const formatTime = (iso) =>
  new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
const shorten = (text) => (text.length > 80 ? `${text.slice(0, 80)}…` : text || '(kosong)');

// Riwayat perubahan risiko pada workspace aktif (baca saja, semua peran)
export default function AuditLogModal({ auditLog, profile, showToast, onClose }) {
  const [query, setQuery] = useState('');
  const [busy, runBusy] = useBusy();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const newestFirst = [...auditLog].reverse();
    if (!q) return newestFirst;
    return newestFirst.filter((e) =>
      [e.riskCode, e.statement, e.user, e.userName, e.action]
        .some((v) => String(v || '').toLowerCase().includes(q))
    );
  }, [auditLog, query]);

  const handleExport = () =>
    runBusy(async () => {
      if (filtered.length === 0) return;
      try {
        await exportAuditLogToExcel(profile, filtered);
        showToast(`Riwayat (${filtered.length} entri) berhasil diekspor ke Excel.`);
      } catch (err) {
        console.error('Gagal mengekspor riwayat ke Excel:', err);
        showToast('Gagal membuat file Excel riwayat perubahan.', 'error');
      }
    });

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 print:hidden">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="audit-log-title"
        className="bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-xl shadow-2xl max-w-3xl w-full max-h-[85vh] flex flex-col"
      >
        <div className="flex items-center justify-between gap-3 p-5 pb-3">
          <h4 id="audit-log-title" className="font-semibold text-sm flex items-center gap-2">
            <History className="w-4 h-4 text-[var(--accent-emerald)]" />
            <span>Riwayat Perubahan Risiko</span>
          </h4>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={filtered.length === 0 || busy}
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ui-btn-secondary disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <FileDown className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
              <span>{busy ? 'Memproses…' : `Ekspor Excel (${filtered.length} entri)`}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="px-5 pb-3">
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kode risiko, pernyataan, atau pengguna…"
            className="w-full px-3 py-2 text-sm ui-input"
          />
          <p className="text-[11px] text-[var(--text-secondary)] mt-1.5">
            {filtered.length > MAX_SHOWN
              ? `Menampilkan ${MAX_SHOWN} terbaru dari ${filtered.length} entri. Persempit dengan pencarian.`
              : `${filtered.length} entri`}
          </p>
        </div>
        <ul className="overflow-y-auto px-5 pb-5 space-y-2">
          {filtered.length === 0 && (
            <li className="text-xs text-[var(--text-secondary)] py-6 text-center">
              Belum ada perubahan yang tercatat.
            </li>
          )}
          {filtered.slice(0, MAX_SHOWN).map((e) => {
            const meta = ACTION_META[e.action] || ACTION_META.ubah;
            return (
              <li
                key={e.id}
                className="border border-[var(--border-subtle)] rounded-lg p-3 text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className={`font-semibold ${meta.className}`}>{meta.label}</span>
                  <span className="font-mono">{e.riskCode}</span>
                  <span className="text-[var(--text-secondary)]">
                    oleh {e.userName} (@{e.user}) · {formatTime(e.at)}
                  </span>
                </div>
                {e.statement && (
                  <p className="text-[var(--text-secondary)]">{shorten(e.statement)}</p>
                )}
                {e.changes.map((c) => (
                  <p key={c.field}>
                    <span className="font-medium">{AUDIT_FIELD_LABELS[c.field] || c.field}:</span>{' '}
                    <span className="line-through opacity-60">{shorten(c.from)}</span> →{' '}
                    <span>{shorten(c.to)}</span>
                  </p>
                ))}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
