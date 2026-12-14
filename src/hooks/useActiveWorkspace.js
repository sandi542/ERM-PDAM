import { useMemo, useCallback } from 'react';
import { diffRisks, appendAudit } from '../utils/auditLog';

// Data workspace aktif beserta setter per field (profile, settings, checklists, risks).
// Setiap perubahan risiko otomatis dicatat ke auditLog workspace atas nama currentUser.
export function useActiveWorkspace(workspaces, setWorkspaces, activeWorkspaceId, currentUser) {
  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0],
    [workspaces, activeWorkspaceId]
  );

  const updateActiveWorkspaceField = useCallback(
    (field, updater) => {
      setWorkspaces((prev) =>
        prev.map((ws) => {
          if (ws.id !== activeWorkspace.id) return ws;
          const nextVal = typeof updater === 'function' ? updater(ws[field]) : updater;
          return { ...ws, [field]: nextVal };
        })
      );
    },
    [activeWorkspace.id, setWorkspaces]
  );

  const setProfile = useCallback(
    (updater) => updateActiveWorkspaceField('profile', updater),
    [updateActiveWorkspaceField]
  );
  const setSettings = useCallback(
    (updater) => updateActiveWorkspaceField('settings', updater),
    [updateActiveWorkspaceField]
  );
  const setChecklists = useCallback(
    (updater) => updateActiveWorkspaceField('checklists', updater),
    [updateActiveWorkspaceField]
  );
  const setRisks = useCallback(
    (updater) => {
      // Waktu diambil di luar updater agar updater tetap murni (StrictMode memanggilnya 2x)
      const at = new Date().toISOString();
      setWorkspaces((prev) =>
        prev.map((ws) => {
          if (ws.id !== activeWorkspace.id) return ws;
          const risks = typeof updater === 'function' ? updater(ws.risks) : updater;
          const auditLog = appendAudit(ws.auditLog, diffRisks(ws.risks, risks), currentUser, at);
          return { ...ws, risks, auditLog };
        })
      );
    },
    [activeWorkspace.id, setWorkspaces, currentUser]
  );
  const setAuditLog = useCallback(
    (updater) => updateActiveWorkspaceField('auditLog', updater),
    [updateActiveWorkspaceField]
  );

  return {
    activeWorkspace,
    profile: activeWorkspace.profile,
    settings: activeWorkspace.settings,
    checklists: activeWorkspace.checklists,
    risks: activeWorkspace.risks,
    auditLog: activeWorkspace.auditLog || [],
    setProfile,
    setSettings,
    setChecklists,
    setRisks,
    setAuditLog,
  };
}
