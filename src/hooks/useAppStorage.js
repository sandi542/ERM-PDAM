import { useState, useEffect, useRef } from 'react';
import {
  WORKSPACES_STORAGE_KEY,
  STORAGE_KEY,
  LEGACY_STORAGE_KEY,
  DEFAULT_CHECKLISTS,
  DEFAULT_PROFILE,
  DEFAULT_RISKS,
  DEFAULT_USERS,
  createDefaultSettings,
} from '../constants/defaults';
import { normalizeSettings } from '../utils/riskHelpers';

// Urutan sumber: file data.json (Electron), lalu localStorage (mode browser / data lama).
// Jika file rusak, lanjut ke localStorage agar data tidak tertimpa data bawaan.
function readSavedState() {
  const sources = [window.electronAPI?.loadData?.(), localStorage.getItem(WORKSPACES_STORAGE_KEY)];
  for (const raw of sources) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.workspaces) && parsed.workspaces.length > 0) return parsed;
    } catch {
      // sumber kosong atau rusak, coba sumber berikutnya
    }
  }
  return null;
}

function loadInitialAppState() {
  try {
    const parsed = readSavedState();
    if (parsed) {
      return {
        workspaces: parsed.workspaces.map((ws) => ({
          ...ws,
          profile: ws.profile || DEFAULT_PROFILE,
          settings: normalizeSettings(ws.settings),
          checklists: Array.isArray(ws.checklists) ? ws.checklists : DEFAULT_CHECKLISTS,
          risks: Array.isArray(ws.risks) ? ws.risks : [],
        })),
        activeWorkspaceId: parsed.activeWorkspaceId || parsed.workspaces[0].id,
        users:
          Array.isArray(parsed.users) && parsed.users.length > 0
            ? parsed.users
            : DEFAULT_USERS,
      };
    }

    // Migrasi otomatis dari penyimpanan v4 / v3 agar data lama tidak hilang
    const legacyRaw =
      localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      const wsId = 'ws-default';
      return {
        workspaces: [
          {
            id: wsId,
            createdAt: new Date().toISOString(),
            profile: legacy.profile || DEFAULT_PROFILE,
            settings: normalizeSettings(legacy.settings),
            checklists: Array.isArray(legacy.checklists)
              ? legacy.checklists
              : DEFAULT_CHECKLISTS,
            risks: Array.isArray(legacy.risks) ? legacy.risks : DEFAULT_RISKS,
          },
        ],
        activeWorkspaceId: wsId,
        users:
          Array.isArray(legacy.users) && legacy.users.length > 0
            ? legacy.users
            : DEFAULT_USERS,
      };
    }
  } catch {
    // abaikan error parsing
  }

  return {
    workspaces: [
      {
        id: 'ws-default',
        createdAt: new Date().toISOString(),
        profile: DEFAULT_PROFILE,
        settings: createDefaultSettings(),
        checklists: DEFAULT_CHECKLISTS,
        risks: DEFAULT_RISKS,
      },
    ],
    activeWorkspaceId: 'ws-default',
    users: DEFAULT_USERS,
  };
}

export function useAppStorage() {
  const [initialState] = useState(loadInitialAppState);
  const [workspaces, setWorkspaces] = useState(initialState.workspaces);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(initialState.activeWorkspaceId);
  const [users, setUsers] = useState(initialState.users);

  const latestRef = useRef({ workspaces, activeWorkspaceId, users });
  latestRef.current = { workspaces, activeWorkspaceId, users };

  // Simpan otomatis ke localStorage dengan debounce 250ms agar input tidak lag
  useEffect(() => {
    const timer = setTimeout(() => {
      const json = JSON.stringify({ workspaces, activeWorkspaceId, users });
      window.electronAPI?.saveData(json).then((res) => {
        if (!res.success) console.error('Gagal menyimpan ke file data:', res.error);
      });
      try {
        localStorage.setItem(WORKSPACES_STORAGE_KEY, json);
      } catch (err) {
        console.error('Gagal menyimpan ke localStorage:', err);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [workspaces, activeWorkspaceId, users]);

  // Pastikan perubahan terakhir langsung tersimpan sebelum jendela ditutup
  useEffect(() => {
    const flush = () => {
      const json = JSON.stringify(latestRef.current);
      window.electronAPI?.saveDataSync(json);
      try {
        localStorage.setItem(WORKSPACES_STORAGE_KEY, json);
      } catch {
        // abaikan error storage saat unload
      }
    };
    window.addEventListener('beforeunload', flush);
    return () => window.removeEventListener('beforeunload', flush);
  }, []);

  return {
    workspaces,
    setWorkspaces,
    activeWorkspaceId,
    setActiveWorkspaceId,
    users,
    setUsers,
  };
}
