import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import { useBusy } from '../../hooks/useBusy';
import { MIN_PASSWORD_LENGTH } from '../../constants/defaults';

export function ResetPasswordModal({ targetUser, onSave, onClose }) {
  const [newPassword, setNewPassword] = useState('');
  const [busy, runBusy] = useBusy();

  if (!targetUser) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await runBusy(() => onSave(targetUser, newPassword));
    if (ok) {
      setNewPassword('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 print:hidden">
      <form
        onSubmit={handleSubmit}
        className="bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-xl shadow-2xl max-w-sm w-full p-5 space-y-4"
      >
        <h4 className="font-semibold text-[var(--text-primary)] text-sm">
          Reset Password (<span className="font-mono">@{targetUser.username}</span>)
        </h4>
        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
            Password Baru (min. {MIN_PASSWORD_LENGTH} karakter)
          </label>
          <input
            type="password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            autoFocus
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-3 py-2 text-sm ui-input"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium ui-btn-secondary"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={busy}
            className="px-3.5 py-2 text-xs font-medium ui-btn-primary"
          >
            {busy ? 'Memproses…' : 'Simpan Password'}
          </button>
        </div>
      </form>
    </div>
  );
}

// forced: password masih bawaan, modal tak bisa ditutup kecuali Keluar (onClose = logout)
export function SelfPasswordModal({ onSave, onClose, forced = false }) {
  const [form, setForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [busy, runBusy] = useBusy();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await runBusy(() => onSave(form));
    if (ok) {
      setForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      if (!forced) onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 print:hidden">
      <form
        onSubmit={handleSubmit}
        className="bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-xl shadow-2xl max-w-sm w-full p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h4 className="font-semibold text-[var(--text-primary)] text-sm flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[var(--accent-emerald)]" />
            <span>{forced ? 'Wajib Ganti Password Bawaan' : 'Ubah Password Saya'}</span>
          </h4>
          {!forced && (
            <button
              type="button"
              onClick={onClose}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        {forced && (
          <p className="text-xs text-[var(--text-secondary)]">
            Akun ini masih memakai password bawaan. Ganti password untuk melanjutkan.
          </p>
        )}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Password Lama
            </label>
            <input
              type="password"
              required
              autoFocus
              value={form.oldPassword}
              onChange={(e) => setForm({ ...form, oldPassword: e.target.value })}
              className="w-full px-3 py-2 text-sm ui-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Password Baru (min. {MIN_PASSWORD_LENGTH} karakter)
            </label>
            <input
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              className="w-full px-3 py-2 text-sm ui-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Konfirmasi Password Baru
            </label>
            <input
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className="w-full px-3 py-2 text-sm ui-input"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium ui-btn-secondary"
          >
            {forced ? 'Keluar' : 'Batal'}
          </button>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 text-xs font-medium ui-btn-primary"
          >
            {busy ? 'Memproses…' : 'Simpan Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
