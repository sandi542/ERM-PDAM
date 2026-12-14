import { DEFAULT_CHECKLISTS } from '../constants/defaults';

// Workspace multi-entitas / multi-tahun: pindah, buat, hapus
export function useWorkspaceActions({
  workspaces,
  setWorkspaces,
  activeWorkspaceId,
  setActiveWorkspaceId,
  profile,
  settings,
  checklists,
  risks,
  resetPdfOptions,
  showToast,
  setConfirmDialog,
}) {
  const handleSwitchWorkspace = (wsId) => {
    setActiveWorkspaceId(wsId);
    const target = workspaces.find((w) => w.id === wsId);
    if (target) {
      resetPdfOptions(target.profile.period);
      showToast(`Berpindah ke: ${target.profile.entityName} (${target.profile.period})`);
    }
  };

  const handleCreateWorkspace = (form) => {
    const entityName = form.entityName.trim();
    const period = form.period.trim() || String(new Date().getFullYear());
    if (!entityName) {
      showToast('Nama entitas wajib diisi.', 'error');
      return false;
    }

    const newId = `ws-${Date.now()}`;
    const isClone = form.mode === 'clone_active';

    const nextWorkspace = {
      id: newId,
      createdAt: new Date().toISOString(),
      profile: {
        entityName,
        period,
        picName: form.picName.trim() || (isClone ? profile.picName : ''),
        strategicObjectives: isClone ? [...(profile.strategicObjectives || [])] : [],
      },
      settings: JSON.parse(JSON.stringify(settings)),
      checklists: isClone
        ? JSON.parse(JSON.stringify(checklists))
        : DEFAULT_CHECKLISTS.map((c) => ({
            ...c,
            status: 'Belum Ada',
            docReference: '',
            notes: '',
          })),
      risks: isClone
        ? risks.map((r) => ({
            ...JSON.parse(JSON.stringify(r)),
            rtpStatus: 'Belum Jalan',
            rtpEvidence: '',
            reviewNotes: '',
            actualResidualProb: null,
            actualResidualImpact: null,
            lossEvents: [],
          }))
        : [],
    };

    setWorkspaces((prev) => [...prev, nextWorkspace]);
    setActiveWorkspaceId(newId);
    resetPdfOptions(period);
    showToast(`Entitas "${entityName} (${period})" berhasil dibuat dan diaktifkan.`);
    return true;
  };

  const handleDeleteWorkspace = (ws) => {
    if (workspaces.length <= 1) {
      showToast('Minimal harus ada 1 entitas/workspace aktif.', 'error');
      return;
    }
    setConfirmDialog({
      title: `Hapus Entitas "${ws.profile.entityName} (${ws.profile.period})"?`,
      message:
        'Seluruh data risiko, checklist, dan parameter pada entitas/tahun ini akan dihapus permanen. Pastikan Anda sudah melakukan Backup JSON jika diperlukan.',
      confirmLabel: 'Hapus Entitas',
      onConfirm: () => {
        const remaining = workspaces.filter((w) => w.id !== ws.id);
        setWorkspaces(remaining);
        if (activeWorkspaceId === ws.id && remaining[0]) {
          setActiveWorkspaceId(remaining[0].id);
          resetPdfOptions(remaining[0].profile.period);
        }
        setConfirmDialog(null);
        showToast(`Entitas "${ws.profile.entityName}" dihapus.`);
      },
    });
  };

  return { handleSwitchWorkspace, handleCreateWorkspace, handleDeleteWorkspace };
}
