import { normalizeSettings } from '../utils/riskHelpers';
import { exportToExcelWorkbook } from '../utils/excelExport';

// Backup & restore JSON, ekspor Excel
export function useBackupActions({
  profile,
  settings,
  checklists,
  risks,
  auditLog,
  users,
  setProfile,
  setSettings,
  setChecklists,
  setRisks,
  setAuditLog,
  setUsers,
  currentUser,
  setSession,
  resetPdfOptions,
  showToast,
}) {
  const handleBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'MR Mandiri Offline v5',
      profile,
      settings,
      checklists,
      risks,
      auditLog,
      users,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (profile.entityName || 'MR_Mandiri').replace(/[^a-zA-Z0-9]/g, '_');
    a.href = url;
    a.download = `Backup_MR_${safeName}_${profile.period}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup JSON lengkap berhasil diunduh.');
  };

  const handleRestoreJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target.result);
        if (!parsed.profile || !Array.isArray(parsed.checklists) || !Array.isArray(parsed.risks)) {
          showToast('Format file backup JSON tidak valid.', 'error');
          return;
        }
        setProfile(parsed.profile);
        if (parsed.settings) setSettings(normalizeSettings(parsed.settings));
        setChecklists(parsed.checklists);
        // Riwayat dari backup dipulihkan dulu; selisih risiko akibat restore lalu tercatat di atasnya
        if (Array.isArray(parsed.auditLog)) setAuditLog(parsed.auditLog);
        setRisks(parsed.risks);
        if (Array.isArray(parsed.users) && parsed.users.length > 0) {
          const restoredUsers = parsed.users;
          // Pertahankan sesi admin saat ini agar tidak langsung ter-logout bila ID berbeda
          if (currentUser && !restoredUsers.some((u) => u.id === currentUser.id)) {
            const matchedByName = restoredUsers.find(
              (u) => u.username.toLowerCase() === currentUser.username.toLowerCase()
            );
            if (matchedByName) {
              setSession(matchedByName.id);
            } else {
              restoredUsers.push(currentUser);
            }
          }
          setUsers(restoredUsers);
        }
        resetPdfOptions(parsed.profile.period);
        showToast('Seluruh data & parameter berhasil dipulihkan.');
      } catch {
        showToast('Gagal membaca file JSON. Pastikan file tidak rusak.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportExcel = async () => {
    try {
      await exportToExcelWorkbook(profile, settings, checklists, risks);
      showToast('File Excel (.xlsx) rapi berisi 4 sheet berhasil diunduh.');
    } catch (err) {
      console.error('Gagal mengekspor Excel:', err);
      showToast('Gagal membuat file Excel (.xlsx).', 'error');
    }
  };

  return { handleBackupJson, handleRestoreJson, handleExportExcel };
}
