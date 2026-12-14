import React, { useState } from 'react';
import { KeyRound, Trash2, UserPlus } from 'lucide-react';
import { useBusy } from '../../../hooks/useBusy';
import { DEFAULT_UNITS, MIN_PASSWORD_LENGTH, ROLE_META } from '../../../constants/defaults';

export default function UsersTab({
  settings,
  users,
  currentUser,
  onAddUser,
  onOpenResetPassword,
  onDeleteUser,
}) {
  const [newUserForm, setNewUserForm] = useState({
    fullName: '',
    username: '',
    password: '',
    role: 'unit',
    unit: settings.units?.[0] || DEFAULT_UNITS[0],
  });

  const [busy, runBusy] = useBusy();

  const handleUserSubmit = async (e) => {
    e.preventDefault();
    const ok = await runBusy(() => onAddUser(newUserForm));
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

  return (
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
              Password Awal (min. {MIN_PASSWORD_LENGTH} karakter)
            </label>
            <input
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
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
            disabled={busy}
            className="w-full py-2 text-xs font-medium ui-btn-primary shadow-xs"
          >
            {busy ? 'Memproses…' : 'Simpan Akun Baru'}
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
  );
}
