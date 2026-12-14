import React, { useState } from 'react';
import { ArrowRightLeft, X, Trash2, FolderPlus, Copy, Plus } from 'lucide-react';

export default function WorkspaceModal({
  workspaces,
  activeWorkspaceId,
  onSwitchWorkspace,
  onDeleteWorkspace,
  onCreateWorkspace,
  onClose,
}) {
  const [form, setForm] = useState({
    entityName: '',
    period: String(new Date().getFullYear()),
    picName: '',
    mode: 'empty_with_settings',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const ok = onCreateWorkspace(form);
    if (ok) {
      setForm({
        entityName: '',
        period: String(new Date().getFullYear()),
        picName: '',
        mode: 'empty_with_settings',
      });
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto print:hidden">
      <div className="bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-canvas)]/70">
          <div className="flex items-center gap-2.5">
            <ArrowRightLeft className="w-4 h-4 text-[var(--accent-emerald)]" />
            <div>
              <h3 className="font-semibold text-[var(--text-primary)] text-sm">
                Manajemen Multi-Entitas &amp; Multi-Tahun
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Kelola beberapa entitas atau tahun anggaran secara terpisah dalam satu aplikasi.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <div className="space-y-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] tabular-nums">
              Entitas / Tahun Tersimpan ({workspaces.length})
            </h4>
            <div className="space-y-2">
              {workspaces.map((ws) => {
                const isActive = ws.id === activeWorkspaceId;
                return (
                  <div
                    key={ws.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      isActive
                        ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-bg)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-[var(--text-primary)] truncate">
                          {ws.profile.entityName}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[10px] font-mono font-semibold tabular-nums">
                          {ws.profile.period}
                        </span>
                        {isActive && (
                          <span className="px-2 py-0.5 rounded-full bg-[var(--accent-emerald)] text-white text-[10px] font-semibold">
                            Aktif
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)] mt-0.5">
                        {ws.risks.length} Risiko &bull; {ws.checklists.length} Item Checklist
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => {
                            onSwitchWorkspace(ws.id);
                            onClose();
                          }}
                          className="px-3 py-1.5 text-xs font-medium ui-btn-primary"
                        >
                          Buka
                        </button>
                      )}
                      {workspaces.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteWorkspace(ws)}
                          className="p-1.5 text-[var(--text-secondary)] hover:text-red-500 rounded hover:bg-red-500/10"
                          title="Hapus Entitas"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 space-y-3"
          >
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-emerald)]">
              Tambah Entitas / Tahun Baru
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  Nama Entitas / Unit Kerja <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Perumda Air Minum Contoh"
                  value={form.entityName}
                  onChange={(e) => setForm({ ...form, entityName: e.target.value })}
                  className="w-full px-3 py-2 text-xs ui-input"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  Tahun / Periode
                </label>
                <input
                  type="text"
                  required
                  placeholder="2027"
                  value={form.period}
                  onChange={(e) => setForm({ ...form, period: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums ui-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setForm({ ...form, mode: 'empty_with_settings' })}
                className={`p-3 rounded-lg border text-left text-xs transition-colors ${
                  form.mode === 'empty_with_settings'
                    ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-bg)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <div className="font-semibold flex items-center gap-1.5">
                  <FolderPlus className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
                  Mulai Kosong (Bawa Parameter)
                </div>
                <p className="text-[10px] opacity-80 mt-0.5">
                  Cocok untuk entitas baru dengan matriks &amp; skala saat ini.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, mode: 'clone_active' })}
                className={`p-3 rounded-lg border text-left text-xs transition-colors ${
                  form.mode === 'clone_active'
                    ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-bg)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <div className="font-semibold flex items-center gap-1.5">
                  <Copy className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
                  Duplikat dari Entitas Aktif
                </div>
                <p className="text-[10px] opacity-80 mt-0.5">
                  Salin sasaran, risiko &amp; checklist ke tahun berikutnya (progres di-reset).
                </p>
              </button>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium ui-btn-primary shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                Buat &amp; Aktifkan Entitas
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
