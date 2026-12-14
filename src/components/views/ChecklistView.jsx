import React from 'react';
import { Lock, Plus, Trash2 } from 'lucide-react';
import { ROLE_META } from '../../constants/defaults';

export default function ChecklistView({
  checklists,
  settings,
  metrics,
  currentUser,
  permissions,
  onAddChecklist,
  onUpdateChecklist,
  onDeleteChecklist,
}) {
  return (
    <div className="space-y-5">
      {!permissions.canEditChecklist && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Mode <strong>Hanya Lihat</strong>: Anda masuk sebagai{' '}
            <strong>{ROLE_META[currentUser.role]?.label}</strong>. Data checklist tidak dapat
            diubah.
          </span>
        </div>
      )}

      <div className="ui-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
          <div>
            <h3 className="font-semibold text-sm text-[var(--text-primary)]">
              Skor Kesiapan Infrastruktur Manajemen Risiko
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
              Bobot aktif: Ada = <span className="font-mono">{settings.checklistWeights.Ada}%</span>,
              Proses = <span className="font-mono">{settings.checklistWeights.Proses}%</span>, Belum
              Ada = <span className="font-mono">{settings.checklistWeights['Belum Ada']}%</span>
            </p>
          </div>
          <span className="text-2xl font-semibold font-mono tabular-nums text-[var(--accent-emerald)]">
            {metrics.checklistScore}%
          </span>
        </div>
        <div className="w-full bg-[var(--bg-subtle)] h-2.5 rounded-full overflow-hidden">
          <div
            className="bg-[var(--accent-emerald)] h-full rounded-full transition-all duration-300"
            style={{ width: `${metrics.checklistScore}%` }}
          />
        </div>
      </div>

      <div className="ui-card overflow-hidden">
        <div className="p-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h4 className="font-semibold text-[var(--text-primary)] text-sm tabular-nums">
            Daftar Periksa Dokumen &amp; Tata Kelola ({checklists.length} Item)
          </h4>
          {permissions.canManageChecklistItems && (
            <button
              type="button"
              onClick={onAddChecklist}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ui-btn-primary print:hidden"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Item Checklist
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--bg-canvas)] text-[var(--text-secondary)] text-[11px] font-semibold uppercase tracking-wider border-b border-[var(--border-subtle)]">
              <tr>
                <th className="py-3 px-3 w-10 text-center">No</th>
                <th className="py-3 px-3 min-w-[240px]">Item Infrastruktur</th>
                <th className="py-3 px-3 w-40">Status</th>
                <th className="py-3 px-3 min-w-[180px]">Keterangan / No. Dokumen</th>
                <th className="py-3 px-3 min-w-[200px]">Catatan Kekurangan</th>
                {permissions.canManageChecklistItems && (
                  <th className="py-3 px-3 w-12 text-center print:hidden">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {checklists.map((item, idx) => (
                <tr key={item.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                  <td className="py-2.5 px-3 text-center font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="text"
                      disabled={!permissions.canManageChecklistItems}
                      value={item.itemName}
                      onChange={(e) => onUpdateChecklist(item.id, 'itemName', e.target.value)}
                      className="w-full bg-transparent border border-transparent hover:border-[var(--border-subtle)] focus:border-[var(--accent-emerald)] focus:bg-[var(--bg-surface)] rounded-md px-2 py-1 text-sm font-medium text-[var(--text-primary)] outline-none disabled:hover:border-transparent"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <select
                      disabled={!permissions.canEditChecklist}
                      value={item.status}
                      onChange={(e) => onUpdateChecklist(item.id, 'status', e.target.value)}
                      className={`w-full text-xs font-semibold rounded-lg px-2.5 py-1.5 border outline-none disabled:opacity-75 ${
                        item.status === 'Ada'
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          : item.status === 'Proses'
                          ? 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30'
                          : 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/30'
                      }`}
                    >
                      <option value="Ada">Ada ({settings.checklistWeights.Ada}%)</option>
                      <option value="Proses">Proses ({settings.checklistWeights.Proses}%)</option>
                      <option value="Belum Ada">
                        Belum Ada ({settings.checklistWeights['Belum Ada']}%)
                      </option>
                    </select>
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="text"
                      disabled={!permissions.canEditChecklist}
                      placeholder="No. SK / Perdir / Tautan"
                      value={item.docReference}
                      onChange={(e) => onUpdateChecklist(item.id, 'docReference', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs ui-input"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="text"
                      disabled={!permissions.canEditChecklist}
                      placeholder="Catatan tindak lanjut..."
                      value={item.notes}
                      onChange={(e) => onUpdateChecklist(item.id, 'notes', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs ui-input"
                    />
                  </td>
                  {permissions.canManageChecklistItems && (
                    <td className="py-2.5 px-3 text-center print:hidden">
                      <button
                        type="button"
                        onClick={() => onDeleteChecklist(item.id, item.itemName)}
                        className="p-1.5 text-[var(--text-secondary)] hover:text-red-500 rounded-md hover:bg-red-500/10 transition-colors"
                        title="Hapus item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
