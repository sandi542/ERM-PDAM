import React, { useState } from 'react';
import { Lock, Building2, Target, Plus, Trash2 } from 'lucide-react';

export default function ProfileView({
  profile,
  permissions,
  onChangeProfile,
  onAddObjective,
  onDeleteObjective,
}) {
  const [newObjective, setNewObjective] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const val = newObjective.trim();
    if (!val) return;
    onAddObjective(val);
    setNewObjective('');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {!permissions.canEditProfile && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Mode <strong>Hanya Lihat</strong>: Profil entitas dan sasaran strategis hanya dapat
            diubah oleh <strong>Admin / Koordinator MR</strong>.
          </span>
        </div>
      )}

      <div className="ui-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Building2 className="w-4 h-4 text-[var(--accent-emerald)]" />
          <h3 className="font-semibold text-[var(--text-primary)] text-sm">
            Identitas Entitas / Unit Kerja
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Nama Entitas / Unit Kerja
            </label>
            <input
              type="text"
              disabled={!permissions.canEditProfile}
              value={profile.entityName}
              onChange={(e) => onChangeProfile({ ...profile, entityName: e.target.value })}
              className="w-full px-3 py-2 text-sm ui-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Periode / Tahun Evaluasi
            </label>
            <input
              type="text"
              disabled={!permissions.canEditProfile}
              value={profile.period}
              onChange={(e) => onChangeProfile({ ...profile, period: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums ui-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Nama Penanggung Jawab (Pemilik Risiko)
            </label>
            <input
              type="text"
              disabled={!permissions.canEditProfile}
              value={profile.picName}
              onChange={(e) => onChangeProfile({ ...profile, picName: e.target.value })}
              className="w-full px-3 py-2 text-sm ui-input"
            />
          </div>
        </div>
      </div>

      {/* Daftar Sasaran Strategis */}
      <div className="ui-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-[var(--accent-emerald)]" />
          <div>
            <h3 className="font-semibold text-[var(--text-primary)] text-sm">
              Daftar Sasaran Strategis / Tujuan Organisasi
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Sasaran yang didaftarkan di sini muncul sebagai pilihan cepat saat mengisi Risk
              Register.
            </p>
          </div>
        </div>

        {permissions.canEditProfile && (
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              placeholder="Tambahkan sasaran strategis baru..."
              value={newObjective}
              onChange={(e) => setNewObjective(e.target.value)}
              className="flex-1 px-3 py-2 text-sm ui-input"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium ui-btn-primary shrink-0"
            >
              <Plus className="w-4 h-4" />
              Tambah
            </button>
          </form>
        )}

        <div className="space-y-2">
          {(profile.strategicObjectives || []).length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)] italic py-4 text-center">
              Belum ada sasaran strategis yang ditambahkan.
            </p>
          ) : (
            (profile.strategicObjectives || []).map((obj, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70"
              >
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="text-sm text-[var(--text-primary)]">{obj}</span>
                </div>
                {permissions.canEditProfile && (
                  <button
                    type="button"
                    onClick={() => onDeleteObjective(idx)}
                    className="p-1.5 text-[var(--text-secondary)] hover:text-red-500 rounded-md hover:bg-red-500/10 transition-colors shrink-0"
                    title="Hapus sasaran"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
