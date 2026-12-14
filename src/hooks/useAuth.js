import { useState, useMemo, useCallback } from 'react';
import { SESSION_KEY, MIN_PASSWORD_LENGTH, isDefaultPasswordHash } from '../constants/defaults';
import { hashPasswordLocal, hashPassword, verifyPassword, isLegacyHash } from '../utils/auth';

const isDefaultPassword = (plain) => isDefaultPasswordHash(hashPasswordLocal(plain));

// Sesi login lokal, hak akses berbasis peran (RBAC), dan manajemen pengguna
export function useAuth({ users, setUsers, showToast, setConfirmDialog }) {
  const [currentUserId, setCurrentUserId] = useState(() => {
    try {
      return localStorage.getItem(SESSION_KEY) || null;
    } catch {
      return null;
    }
  });
  const [loginError, setLoginError] = useState('');

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || null,
    [users, currentUserId]
  );

  const mustChangePassword = !!currentUser && isDefaultPasswordHash(currentUser.passwordHash);

  const permissions = useMemo(() => {
    const role = currentUser?.role;
    const isAdmin = role === 'admin';
    const isUnit = role === 'unit';
    const isReviewer = role === 'reviewer';

    const canManageRiskRow = (risk) => {
      if (isAdmin) return true;
      if (!isUnit) return false;
      if (!currentUser?.unit || currentUser.unit === 'Semua Unit') return true;
      return risk.pic === currentUser.unit;
    };

    return {
      isAdmin,
      isUnit,
      isReviewer,
      canEditProfile: isAdmin,
      canEditChecklist: isAdmin || isUnit,
      canManageChecklistItems: isAdmin,
      canAddRisk: isAdmin || isUnit,
      canEditRisk: canManageRiskRow,
      canDeleteRisk: canManageRiskRow,
      canEditRtpProgress: canManageRiskRow,
      canEditReviewNotes: isReviewer || isAdmin,
      canAccessSettings: isAdmin,
      canBackupRestore: isAdmin,
    };
  }, [currentUser]);

  // Simpan/hapus ID sesi (null = logout)
  const setSession = useCallback((id) => {
    setCurrentUserId(id);
    try {
      if (id) localStorage.setItem(SESSION_KEY, id);
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      // abaikan error storage
    }
  }, []);

  // Mengembalikan true jika berhasil login
  const login = async (username, password) => {
    const uname = String(username || '').trim().toLowerCase();
    const matched = users.find((u) => u.username.toLowerCase() === uname);
    if (!matched || !(await verifyPassword(password, matched.passwordHash))) {
      setLoginError('Username atau password tidak sesuai.');
      return false;
    }
    // Migrasi hash lama ke PBKDF2. Password bawaan dibiarkan agar tetap terdeteksi wajib ganti.
    if (isLegacyHash(matched.passwordHash) && !isDefaultPassword(password)) {
      const passwordHash = await hashPassword(password);
      setUsers((prev) => prev.map((u) => (u.id === matched.id ? { ...u, passwordHash } : u)));
    }
    setSession(matched.id);
    setLoginError('');
    showToast(`Selamat datang, ${matched.fullName}!`);
    return true;
  };

  const logout = () => setSession(null);

  const handleAddUser = async (form) => {
    const uname = form.username.trim().toLowerCase().replace(/\s+/g, '');
    const fname = form.fullName.trim();
    if (!uname || !fname || form.password.length < MIN_PASSWORD_LENGTH) {
      showToast(`Nama, username, dan password (min. ${MIN_PASSWORD_LENGTH} karakter) wajib diisi.`, 'error');
      return false;
    }
    if (users.some((u) => u.username.toLowerCase() === uname)) {
      showToast('Username tersebut sudah digunakan.', 'error');
      return false;
    }
    if (isDefaultPassword(form.password)) {
      showToast('Password tidak boleh sama dengan password bawaan.', 'error');
      return false;
    }
    const created = {
      id: `usr-${Date.now()}`,
      username: uname,
      passwordHash: await hashPassword(form.password),
      fullName: fname,
      role: form.role,
      unit: form.role === 'unit' ? form.unit || 'Semua Unit' : 'Semua Unit',
    };
    setUsers((prev) => [...prev, created]);
    showToast(`Akun "${uname}" berhasil ditambahkan.`);
    return true;
  };

  const handleDeleteUser = (user) => {
    if (user.id === currentUser?.id) {
      showToast('Anda tidak dapat menghapus akun yang sedang aktif.', 'error');
      return;
    }
    const adminCount = users.filter((u) => u.role === 'admin').length;
    if (user.role === 'admin' && adminCount <= 1) {
      showToast('Minimal harus ada 1 akun Admin aktif.', 'error');
      return;
    }
    setConfirmDialog({
      title: `Hapus Akun "${user.username}"?`,
      message: `Pengguna ${user.fullName} tidak akan dapat masuk ke aplikasi lagi.`,
      confirmLabel: 'Hapus Akun',
      onConfirm: () => {
        setUsers((prev) => prev.filter((u) => u.id !== user.id));
        setConfirmDialog(null);
        showToast(`Akun "${user.username}" dihapus.`);
      },
    });
  };

  const handleSaveResetPassword = async (targetUser, newPassword) => {
    if (!targetUser || newPassword.length < MIN_PASSWORD_LENGTH) {
      showToast(`Password baru minimal ${MIN_PASSWORD_LENGTH} karakter.`, 'error');
      return false;
    }
    if (isDefaultPassword(newPassword)) {
      showToast('Password baru tidak boleh sama dengan password bawaan.', 'error');
      return false;
    }
    const passwordHash = await hashPassword(newPassword);
    setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? { ...u, passwordHash } : u)));
    showToast(`Password untuk "${targetUser.username}" berhasil diperbarui.`);
    return true;
  };

  const handleSelfChangePassword = async (form) => {
    if (!currentUser) return false;
    if (!(await verifyPassword(form.oldPassword, currentUser.passwordHash))) {
      showToast('Password lama tidak sesuai.', 'error');
      return false;
    }
    if (form.newPassword.length < MIN_PASSWORD_LENGTH) {
      showToast(`Password baru minimal ${MIN_PASSWORD_LENGTH} karakter.`, 'error');
      return false;
    }
    if (isDefaultPassword(form.newPassword)) {
      showToast('Password baru tidak boleh sama dengan password bawaan.', 'error');
      return false;
    }
    if (form.newPassword !== form.confirmPassword) {
      showToast('Konfirmasi password baru tidak cocok.', 'error');
      return false;
    }
    const passwordHash = await hashPassword(form.newPassword);
    setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? { ...u, passwordHash } : u)));
    showToast('Password Anda berhasil diperbarui.');
    return true;
  };

  return {
    currentUser,
    mustChangePassword,
    permissions,
    loginError,
    setSession,
    login,
    logout,
    handleAddUser,
    handleDeleteUser,
    handleSaveResetPassword,
    handleSelfChangePassword,
  };
}
