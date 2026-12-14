import { useMemo, useCallback } from 'react';

// Data workspace aktif beserta setter per field (profile, settings, checklists, risks)
export function useActiveWorkspace(workspaces, setWorkspaces, activeWorkspaceId) {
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
    (updater) => updateActiveWorkspaceField('risks', updater),
    [updateActiveWorkspaceField]
  );

  return {
    activeWorkspace,
    profile: activeWorkspace.profile,
    settings: activeWorkspace.settings,
    checklists: activeWorkspace.checklists,
    risks: activeWorkspace.risks,
    setProfile,
    setSettings,
    setChecklists,
    setRisks,
  };
}
