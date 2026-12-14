import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  LayoutDashboard,
  Building2,
  ClipboardCheck,
  FileSpreadsheet,
  Activity,
  Settings,
} from 'lucide-react';
import {
  SESSION_KEY,
  SIDEBAR_COLLAPSED_KEY,
  ROLE_META,
  MATRIX_PRESETS,
  DEFAULT_CHECKLISTS,
  DEFAULT_RISK_CODE_CONFIG,
  DEFAULT_SETTINGS,
  createDefaultSettings,
} from './constants/defaults';
import { hashPasswordLocal } from './utils/auth';
import {
  generateCategoryCodeFromName,
  normalizeSettings,
  formatRiskCode,
  getCategoryCode,
  generateNextRiskCode,
  getMatrixScore,
  getRiskLevel,
  getDeadlineStatus,
  formatPrintTimestamp,
} from './utils/riskHelpers';
import { exportToExcelWorkbook } from './utils/excelExport';
import { useAppStorage } from './hooks/useAppStorage';
import LoginPage from './components/auth/LoginPage';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import PrintPreview from './components/print/PrintPreview';
import DashboardView from './components/views/DashboardView';
import ProfileView from './components/views/ProfileView';
import ChecklistView from './components/views/ChecklistView';
import RiskRegisterView from './components/views/RiskRegisterView';
import MonitoringView from './components/views/MonitoringView';
import SettingsView from './components/views/SettingsView';
import RiskFormModal from './components/modals/RiskFormModal';
import PdfExportModal from './components/modals/PdfExportModal';
import BulkImportModal from './components/modals/BulkImportModal';
import LossEventModal from './components/modals/LossEventModal';
import WorkspaceModal from './components/modals/WorkspaceModal';
import { ResetPasswordModal, SelfPasswordModal } from './components/modals/PasswordModals';
import { ConfirmDialog, Toast } from './components/modals/ConfirmDialog';

const createInitialPdfOptions = (period) => ({
  reportFrequency: 'Triwulanan',
  reportPeriodLabel: `Triwulan IV Tahun ${period || new Date().getFullYear()}`,
  reportNumber: '',
  includeReviewNotes: true,
  includeHeatmap: true,
  includeChecklist: true,
  includePriorityRisks: true,
  includeSignature: true,
  executiveSummary: '',
  preparedBy: '',
  approvedBy: '',
});

export default function App() {
  const {
    workspaces,
    setWorkspaces,
    activeWorkspaceId,
    setActiveWorkspaceId,
    users,
    setUsers,
  } = useAppStorage();

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0],
    [workspaces, activeWorkspaceId]
  );

  const profile = activeWorkspace.profile;
  const settings = activeWorkspace.settings;
  const checklists = activeWorkspace.checklists;
  const risks = activeWorkspace.risks;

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

  // Autentikasi & Sesi Login Lokal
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

  // Hak Akses Berbasis Peran (RBAC)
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

  // Navigasi & Filter lintas halaman
  const [activeTab, setActiveTab] = useState('dashboard');
  const [settingsSubTab, setSettingsSubTab] = useState('matrix');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [monDeadline, setMonDeadline] = useState('ALL');

  const toggleSidebarCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // abaikan error storage
      }
      return next;
    });
  }, []);

  // Shortcut Ctrl+B / Cmd+B untuk mengecilkan/membesarkan sidebar
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebarCollapse();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleSidebarCollapse]);

  // Modal & Notifikasi
  const [selfPwdModalOpen, setSelfPwdModalOpen] = useState(false);
  const [resetPwdTarget, setResetPwdTarget] = useState(null);
  const [evalModalRiskId, setEvalModalRiskId] = useState(null);
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [riskModalOpen, setRiskModalOpen] = useState(false);
  const [editingRiskId, setEditingRiskId] = useState(null);
  const [riskForm, setRiskForm] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);

  // Ekspor PDF & Print Preview
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfType, setPdfType] = useState('register_table');
  const [pdfOptions, setPdfOptions] = useState(() => createInitialPdfOptions(profile.period));
  const [printPreviewData, setPrintPreviewData] = useState(null);
  const [isSavingPdf, setIsSavingPdf] = useState(false);

  const fileInputRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Pastikan non-admin tidak tertahan di tab Pengaturan Parameter
  useEffect(() => {
    if (currentUser && activeTab === 'settings' && !permissions.canAccessSettings) {
      setActiveTab('dashboard');
    }
  }, [currentUser, activeTab, permissions.canAccessSettings]);

  // ==========================================================================
  // HANDLER AUTENTIKASI & MANAJEMEN PENGGUNA
  // ==========================================================================

  const handleLogin = (username, password) => {
    const uname = String(username || '').trim().toLowerCase();
    const matched = users.find((u) => u.username.toLowerCase() === uname);
    if (!matched || matched.passwordHash !== hashPasswordLocal(password)) {
      setLoginError('Username atau password tidak sesuai.');
      return false;
    }
    setCurrentUserId(matched.id);
    try {
      localStorage.setItem(SESSION_KEY, matched.id);
    } catch {
      // abaikan error storage
    }
    setLoginError('');
    setActiveTab('dashboard');
    showToast(`Selamat datang, ${matched.fullName}!`);
    return true;
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // abaikan error storage
    }
    setMobileMenuOpen(false);
    setActiveTab('dashboard');
  };

  const handleAddUser = (form) => {
    const uname = form.username.trim().toLowerCase().replace(/\s+/g, '');
    const fname = form.fullName.trim();
    if (!uname || !fname || form.password.length < 4) {
      showToast('Nama, username, dan password (min. 4 karakter) wajib diisi.', 'error');
      return false;
    }
    if (users.some((u) => u.username.toLowerCase() === uname)) {
      showToast('Username tersebut sudah digunakan.', 'error');
      return false;
    }
    const created = {
      id: `usr-${Date.now()}`,
      username: uname,
      passwordHash: hashPasswordLocal(form.password),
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

  const handleSaveResetPassword = (targetUser, newPassword) => {
    if (!targetUser || newPassword.length < 4) {
      showToast('Password baru minimal 4 karakter.', 'error');
      return false;
    }
    setUsers((prev) =>
      prev.map((u) =>
        u.id === targetUser.id ? { ...u, passwordHash: hashPasswordLocal(newPassword) } : u
      )
    );
    showToast(`Password untuk "${targetUser.username}" berhasil diperbarui.`);
    return true;
  };

  const handleSelfChangePassword = (form) => {
    if (!currentUser) return false;
    if (hashPasswordLocal(form.oldPassword) !== currentUser.passwordHash) {
      showToast('Password lama tidak sesuai.', 'error');
      return false;
    }
    if (form.newPassword.length < 4) {
      showToast('Password baru minimal 4 karakter.', 'error');
      return false;
    }
    if (form.newPassword !== form.confirmPassword) {
      showToast('Konfirmasi password baru tidak cocok.', 'error');
      return false;
    }
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? { ...u, passwordHash: hashPasswordLocal(form.newPassword) }
          : u
      )
    );
    showToast('Password Anda berhasil diperbarui.');
    return true;
  };

  // ==========================================================================
  // HANDLER WORKSPACE (MULTI-ENTITAS / MULTI-TAHUN)
  // ==========================================================================

  const handleSwitchWorkspace = (wsId) => {
    setActiveWorkspaceId(wsId);
    const target = workspaces.find((w) => w.id === wsId);
    if (target) {
      setPdfOptions(createInitialPdfOptions(target.profile.period));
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
    setPdfOptions(createInitialPdfOptions(period));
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
          setPdfOptions(createInitialPdfOptions(remaining[0].profile.period));
        }
        setConfirmDialog(null);
        showToast(`Entitas "${ws.profile.entityName}" dihapus.`);
      },
    });
  };

  // ==========================================================================
  // HANDLER EVALUASI RESIDUAL AKTUAL & KEJADIAN RISIKO (LOSS EVENT)
  // ==========================================================================

  const evalModalRisk = useMemo(
    () => risks.find((r) => r.id === evalModalRiskId) || null,
    [risks, evalModalRiskId]
  );

  const handleUpdateActualResidual = (riskId, prob, impact) => {
    setRisks((prev) =>
      prev.map((r) =>
        r.id === riskId
          ? {
              ...r,
              actualResidualProb: prob ? Number(prob) : null,
              actualResidualImpact: impact ? Number(impact) : null,
            }
          : r
      )
    );
  };

  const handleAddLossEvent = (riskId, riskCode, lossEventForm) => {
    if (!lossEventForm.description.trim()) {
      showToast('Uraian/kronologi kejadian risiko wajib diisi.', 'error');
      return false;
    }
    const createdEvent = {
      id: `lev-${Date.now()}`,
      date: lossEventForm.date || new Date().toISOString().slice(0, 10),
      description: lossEventForm.description.trim(),
      financialLoss: Number(String(lossEventForm.financialLoss || '0').replace(/[^0-9]/g, '')) || 0,
      nonFinancialImpact: lossEventForm.nonFinancialImpact.trim(),
      actionTaken: lossEventForm.actionTaken.trim(),
    };
    setRisks((prev) =>
      prev.map((r) =>
        r.id === riskId ? { ...r, lossEvents: [createdEvent, ...(r.lossEvents || [])] } : r
      )
    );
    showToast(`Kejadian risiko berhasil dicatat pada ${riskCode}.`);
    return true;
  };

  const handleDeleteLossEvent = (riskId, eventId) => {
    setRisks((prev) =>
      prev.map((r) =>
        r.id === riskId
          ? { ...r, lossEvents: (r.lossEvents || []).filter((ev) => ev.id !== eventId) }
          : r
      )
    );
    showToast('Catatan kejadian risiko dihapus.');
  };

  // ==========================================================================
  // HANDLER PROFIL & PENGATURAN PARAMETER
  // ==========================================================================

  const handleAddObjective = (val) => {
    setProfile((prev) => ({
      ...prev,
      strategicObjectives: [...(prev.strategicObjectives || []), val],
    }));
    showToast('Sasaran strategis ditambahkan.');
  };

  const handleDeleteObjective = (idx) => {
    setProfile((prev) => ({
      ...prev,
      strategicObjectives: (prev.strategicObjectives || []).filter((_, i) => i !== idx),
    }));
    showToast('Sasaran strategis dihapus.');
  };

  const handleSelectPreset = (presetKey) => {
    if (presetKey === 'custom') {
      setSettings((prev) => ({ ...prev, preset: 'custom' }));
      showToast('Mode Kustom Manual aktif. Silakan ubah angka langsung di sel matriks.');
      return;
    }
    const preset = MATRIX_PRESETS[presetKey];
    if (!preset) return;
    setSettings((prev) => ({
      ...prev,
      preset: presetKey,
      matrix: preset.matrix.map((row) => [...row]),
      thresholds: { ...preset.thresholds },
      riskAppetite: preset.riskAppetite,
    }));
    showToast(`Model matriks diubah ke: ${preset.name}`);
  };

  const handleMatrixCellChange = (pIdx, iIdx, rawVal) => {
    const num = Math.max(1, Math.min(99, parseInt(rawVal, 10) || 1));
    setSettings((prev) => ({
      ...prev,
      preset: 'custom',
      matrix: prev.matrix.map((row, r) =>
        r === pIdx ? row.map((val, c) => (c === iIdx ? num : val)) : [...row]
      ),
    }));
  };

  const handleThresholdChange = (field, rawVal) => {
    const num = Math.max(1, Math.min(99, parseInt(rawVal, 10) || 1));
    setSettings((prev) => ({
      ...prev,
      thresholds: { ...prev.thresholds, [field]: num },
    }));
  };

  const handleLevelLabelChange = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      levelLabels: { ...prev.levelLabels, [field]: value },
    }));
  };

  const handleRiskAppetiteChange = (rawVal) => {
    setSettings((prev) => ({
      ...prev,
      riskAppetite: Math.max(1, parseInt(rawVal, 10) || 1),
    }));
  };

  const handleScaleChange = (type, level, field, value) => {
    const key = type === 'prob' ? 'probabilityScale' : 'impactScale';
    setSettings((prev) => ({
      ...prev,
      [key]: prev[key].map((item) => (item.level === level ? { ...item, [field]: value } : item)),
    }));
  };

  const handleAddCategory = (rawName, rawCode) => {
    const name = rawName.trim();
    if (!name) return false;
    if (settings.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      showToast('Kategori tersebut sudah ada.', 'error');
      return false;
    }
    const code = (rawCode.trim() || generateCategoryCodeFromName(name))
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
    setSettings((prev) => ({
      ...prev,
      categories: [...prev.categories, { name, code: code || 'UMM' }],
    }));
    showToast(`Kategori "${name} (${code || 'UMM'})" ditambahkan.`);
    return true;
  };

  const handleEditCategory = (idx, field, value) => {
    setSettings((prev) => ({
      ...prev,
      categories: prev.categories.map((c, i) => {
        if (i !== idx) return c;
        if (field === 'code') {
          return { ...c, code: value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) };
        }
        return { ...c, name: value };
      }),
    }));
  };

  const handleDeleteCategory = (idx) => {
    if (settings.categories.length <= 1) {
      showToast('Minimal harus ada 1 kategori risiko.', 'error');
      return;
    }
    setSettings((prev) => ({
      ...prev,
      categories: prev.categories.filter((_, i) => i !== idx),
    }));
    showToast('Kategori risiko dihapus.');
  };

  const handleUpdateRiskCodeConfig = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      riskCodeConfig: {
        ...(prev.riskCodeConfig || DEFAULT_RISK_CODE_CONFIG),
        [field]:
          field === 'prefix' ? value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) : value,
      },
    }));
  };

  const handleApplyCodeFormatToAll = () => {
    if (risks.length === 0) {
      showToast('Belum ada data risiko untuk diperbarui.', 'error');
      return;
    }
    setConfirmDialog({
      title: 'Terapkan Format Kode ke Semua Risiko?',
      message: `Seluruh ${risks.length} kode risiko di Risk Register akan diperbarui secara otomatis mengikuti format penomoran terbaru (${
        settings.riskCodeConfig.numberingMode === 'per_category'
          ? 'Urut Per Kategori'
          : 'Urut Global'
      }).`,
      confirmLabel: 'Ya, Perbarui Semua Kode',
      onConfirm: () => {
        const cfg = settings.riskCodeConfig || DEFAULT_RISK_CODE_CONFIG;
        const perCategoryCounter = {};
        let globalCounter = 0;

        const updated = risks.map((r) => {
          const catCode = getCategoryCode(settings.categories, r.category);
          let nextNum;
          if (cfg.numberingMode === 'per_category') {
            perCategoryCounter[catCode] = (perCategoryCounter[catCode] || 0) + 1;
            nextNum = perCategoryCounter[catCode];
          } else {
            globalCounter += 1;
            nextNum = globalCounter;
          }
          return { ...r, code: formatRiskCode(cfg, catCode, nextNum) };
        });

        setRisks(updated);
        setConfirmDialog(null);
        showToast(`Berhasil memperbarui ${updated.length} kode risiko sesuai format terbaru.`);
      },
    });
  };

  const handleAddUnit = (rawVal) => {
    const val = rawVal.trim();
    if (!val) return false;
    if (settings.units.includes(val)) {
      showToast('Unit / PIC tersebut sudah ada.', 'error');
      return false;
    }
    setSettings((prev) => ({ ...prev, units: [...prev.units, val] }));
    showToast(`Unit/PIC "${val}" ditambahkan.`);
    return true;
  };

  const handleDeleteUnit = (idx) => {
    setSettings((prev) => ({
      ...prev,
      units: prev.units.filter((_, i) => i !== idx),
    }));
    showToast('Unit/PIC dihapus.');
  };

  const handleChecklistWeightChange = (status, rawVal) => {
    setSettings((prev) => ({
      ...prev,
      checklistWeights: {
        ...prev.checklistWeights,
        [status]: Math.max(0, Math.min(100, parseInt(rawVal, 10) || 0)),
      },
    }));
  };

  const handleResetSettings = () => {
    setConfirmDialog({
      title: 'Reset Parameter ke Default?',
      message:
        'Matriks 5×5, batas level, skala kemungkinan/dampak, kategori, unit, prefix kode, dan bobot checklist akan dikembalikan ke pengaturan awal. Data risiko & checklist Anda tetap aman.',
      confirmLabel: 'Ya, Reset Parameter',
      onConfirm: () => {
        setSettings(createDefaultSettings());
        setConfirmDialog(null);
        showToast('Seluruh parameter dikembalikan ke pengaturan default.');
      },
    });
  };

  const handleStartNewEntity = () => {
    setConfirmDialog({
      title: 'Mulai Entitas Baru?',
      message:
        'Data Risiko dan Checklist saat ini akan dikosongkan untuk memulai evaluasi entitas baru, sedangkan seluruh Pengaturan Parameter (matriks, skala, kategori, unit, bobot) tetap dipertahankan.',
      confirmLabel: 'Kosongkan Data & Mulai Baru',
      onConfirm: () => {
        const year = String(new Date().getFullYear());
        setProfile({
          entityName: 'Entitas Baru',
          period: year,
          picName: '',
          strategicObjectives: [],
        });
        setRisks([]);
        setChecklists(
          DEFAULT_CHECKLISTS.map((c) => ({
            ...c,
            status: 'Belum Ada',
            docReference: '',
            notes: '',
          }))
        );
        setPdfOptions(createInitialPdfOptions(year));
        setConfirmDialog(null);
        showToast('Siap memulai entitas baru dengan parameter Anda.');
      },
    });
  };

  // ==========================================================================
  // HANDLER BACKUP, RESTORE, EKSPOR EXCEL & PDF
  // ==========================================================================

  const handleBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'MR Mandiri Offline v5',
      profile,
      settings,
      checklists,
      risks,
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
        setRisks(parsed.risks);
        if (Array.isArray(parsed.users) && parsed.users.length > 0) {
          const restoredUsers = parsed.users;
          // Pertahankan sesi admin saat ini agar tidak langsung ter-logout bila ID berbeda
          if (currentUser && !restoredUsers.some((u) => u.id === currentUser.id)) {
            const matchedByName = restoredUsers.find(
              (u) => u.username.toLowerCase() === currentUser.username.toLowerCase()
            );
            if (matchedByName) {
              setCurrentUserId(matchedByName.id);
              try {
                localStorage.setItem(SESSION_KEY, matchedByName.id);
              } catch {
                // abaikan
              }
            } else {
              restoredUsers.push(currentUser);
            }
          }
          setUsers(restoredUsers);
        }
        setPdfOptions(createInitialPdfOptions(parsed.profile.period));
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

  // ==========================================================================
  // RINGKASAN METRIK DASBOR & CHECKLIST
  // ==========================================================================

  const metrics = useMemo(() => {
    const totalRisks = risks.length;
    const aboveAppetite = risks.filter(
      (r) =>
        getMatrixScore(settings.matrix, r.inherentProb, r.inherentImpact) >=
        Number(settings.riskAppetite)
    ).length;

    const highInherentCount = risks.filter((r) => {
      const sc = getMatrixScore(settings.matrix, r.inherentProb, r.inherentImpact);
      const lvl = getRiskLevel(sc, settings.thresholds, settings.levelLabels).key;
      return lvl === 'high' || lvl === 'veryHigh';
    }).length;

    const highResidualCount = risks.filter((r) => {
      const sc = getMatrixScore(settings.matrix, r.residualProb, r.residualImpact);
      const lvl = getRiskLevel(sc, settings.thresholds, settings.levelLabels).key;
      return lvl === 'high' || lvl === 'veryHigh';
    }).length;

    const evaluatedActualRisks = risks.filter(
      (r) => r.actualResidualProb && r.actualResidualImpact
    );
    const evaluatedActualCount = evaluatedActualRisks.length;
    const highActualCount = evaluatedActualRisks.filter((r) => {
      const sc = getMatrixScore(settings.matrix, r.actualResidualProb, r.actualResidualImpact);
      const lvl = getRiskLevel(sc, settings.thresholds, settings.levelLabels).key;
      return lvl === 'high' || lvl === 'veryHigh';
    }).length;

    const totalLossEvents = risks.reduce(
      (acc, r) => acc + (Array.isArray(r.lossEvents) ? r.lossEvents.length : 0),
      0
    );
    const totalFinancialLoss = risks.reduce(
      (acc, r) =>
        acc + (r.lossEvents || []).reduce((sum, ev) => sum + (Number(ev.financialLoss) || 0), 0),
      0
    );

    const weights = settings.checklistWeights || DEFAULT_SETTINGS.checklistWeights;
    const checklistScore =
      checklists.length === 0
        ? 0
        : Math.round(
            checklists.reduce((acc, item) => acc + Number(weights[item.status] ?? 0), 0) /
              checklists.length
          );

    const risksWithRtp = risks.filter((r) => r.rtp && r.rtp.trim() !== '');
    const rtpTotal = risksWithRtp.length;
    const rtpDone = risksWithRtp.filter((r) => r.rtpStatus === 'Selesai').length;
    const rtpProgress = rtpTotal === 0 ? 0 : Math.round((rtpDone / rtpTotal) * 100);

    const overdueCount = risksWithRtp.filter(
      (r) => getDeadlineStatus(r.deadline, r.rtpStatus).key === 'overdue'
    ).length;
    const dueSoonCount = risksWithRtp.filter(
      (r) => getDeadlineStatus(r.deadline, r.rtpStatus).key === 'due_soon'
    ).length;

    const categoryCounts = (settings.categories || []).map((cat) => ({
      name: cat.name,
      code: cat.code,
      count: risks.filter((r) => r.category === cat.name).length,
    }));

    return {
      totalRisks,
      aboveAppetite,
      highInherentCount,
      highResidualCount,
      evaluatedActualCount,
      highActualCount,
      totalLossEvents,
      totalFinancialLoss,
      overdueCount,
      dueSoonCount,
      checklistScore,
      rtpTotal,
      rtpDone,
      rtpProgress,
      categoryCounts,
    };
  }, [risks, checklists, settings]);

  const openPdfModal = () => {
    const defaultSummary = `Pada periode pelaporan ini, ${profile.entityName || 'entitas'} telah mengidentifikasi sebanyak ${metrics.totalRisks} risiko, dengan ${metrics.aboveAppetite} risiko berada di atas selera risiko (skor >= ${settings.riskAppetite}) yang memerlukan mitigasi prioritas. Tingkat kesiapan infrastruktur manajemen risiko mencapai ${metrics.checklistScore}%, sedangkan progres penyelesaian Rencana Tindak Pengendalian (RTP) tercatat sebesar ${metrics.rtpProgress}% (${metrics.rtpDone} dari ${metrics.rtpTotal} rencana mitigasi selesai).`;

    setPdfOptions((prev) => ({
      ...prev,
      reportPeriodLabel:
        prev.reportPeriodLabel || `Triwulan IV Tahun ${profile.period || new Date().getFullYear()}`,
      executiveSummary: prev.executiveSummary || defaultSummary,
      preparedBy: prev.preparedBy || currentUser?.fullName || 'Koordinator Manajemen Risiko',
      approvedBy: prev.approvedBy || profile.picName || 'Pimpinan Entitas',
    }));
    setPdfModalOpen(true);
  };

  const handleFrequencyChange = (freq) => {
    const yr = profile.period || String(new Date().getFullYear());
    const presetLabels = {
      Mingguan: `Minggu ke-1 Desember ${yr}`,
      Bulanan: `Bulan Desember ${yr}`,
      Triwulanan: `Triwulan IV Tahun ${yr}`,
      Semesteran: `Semester II Tahun ${yr}`,
      Tahunan: `Tahun Buku ${yr}`,
    };
    setPdfOptions((prev) => ({
      ...prev,
      reportFrequency: freq,
      reportPeriodLabel: presetLabels[freq] || `Periode ${yr}`,
    }));
  };

  const handleLaunchPrintPreview = (e) => {
    e.preventDefault();
    setPrintPreviewData({
      type: pdfType,
      printedAt: formatPrintTimestamp(new Date()),
      printedBy: currentUser?.fullName || '-',
      printedRole: ROLE_META[currentUser?.role]?.label || currentUser?.role || '-',
      options: { ...pdfOptions },
    });
    setPdfModalOpen(false);
  };

  const handleExecutePdfExport = async () => {
    if (!printPreviewData) return;
    const isTableMode = printPreviewData.type === 'register_table';
    const safeEntity = (profile.entityName || 'MR_Mandiri').replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = isTableMode
      ? `Risk_Register_${safeEntity}_${profile.period}.pdf`
      : `Laporan_${printPreviewData.options.reportFrequency}_MR_${safeEntity}_${profile.period}.pdf`;

    if (typeof window !== 'undefined' && typeof window.electronAPI?.savePdf === 'function') {
      try {
        setIsSavingPdf(true);
        const res = await window.electronAPI.savePdf({
          landscape: isTableMode,
          fileName,
        });
        if (res?.success) {
          showToast(`PDF berhasil disimpan: ${res.filePath}`);
        } else if (!res?.canceled) {
          showToast(res?.error || 'Gagal menyimpan file PDF.', 'error');
        }
      } catch (err) {
        showToast(`Gagal menyimpan PDF: ${err?.message || 'Terjadi kesalahan'}`, 'error');
      } finally {
        setIsSavingPdf(false);
      }
      return;
    }

    window.print();
  };

  // ==========================================================================
  // HANDLER CHECKLIST & RISK REGISTER
  // ==========================================================================

  const handleUpdateChecklist = (id, field, value) => {
    setChecklists((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleAddChecklist = () => {
    setChecklists((prev) => [
      ...prev,
      {
        id: `chk-${Date.now()}`,
        itemName: 'Item Infrastruktur Baru',
        status: 'Belum Ada',
        docReference: '',
        notes: '',
      },
    ]);
    showToast('Item checklist baru ditambahkan.');
  };

  const handleDeleteChecklist = (id, name) => {
    setConfirmDialog({
      title: 'Hapus Item Checklist?',
      message: `Item "${name}" akan dihapus dari daftar periksa infrastruktur.`,
      confirmLabel: 'Hapus Item',
      onConfirm: () => {
        setChecklists((prev) => prev.filter((item) => item.id !== id));
        setConfirmDialog(null);
        showToast('Item checklist dihapus.');
      },
    });
  };

  const openAddRiskModal = () => {
    const defaultCat = settings.categories?.[0]?.name || 'Operasional';
    const defaultPic =
      permissions.isUnit && currentUser?.unit && currentUser.unit !== 'Semua Unit'
        ? currentUser.unit
        : settings.units?.[0] || '';
    setEditingRiskId(null);
    setRiskForm({
      code: generateNextRiskCode(risks, settings, defaultCat),
      objective: profile.strategicObjectives?.[0] || '',
      category: defaultCat,
      statement: '',
      cause: '',
      impact: '',
      inherentProb: 3,
      inherentImpact: 3,
      existingControl: '',
      rtp: '',
      pic: defaultPic,
      deadline: `${profile.period}-12-31`,
      residualProb: 2,
      residualImpact: 2,
      rtpStatus: 'Belum Jalan',
      rtpEvidence: '',
      reviewNotes: '',
    });
    setRiskModalOpen(true);
  };

  const openEditRiskModal = (risk) => {
    setEditingRiskId(risk.id);
    setRiskForm({ ...risk });
    setRiskModalOpen(true);
  };

  const handleSaveRisk = (e) => {
    e.preventDefault();
    if (!riskForm.statement.trim()) {
      showToast('Pernyataan risiko wajib diisi.', 'error');
      return;
    }
    if (editingRiskId) {
      setRisks((prev) =>
        prev.map((r) => (r.id === editingRiskId ? { ...riskForm, id: editingRiskId } : r))
      );
      showToast(`Risiko ${riskForm.code} berhasil diperbarui.`);
    } else {
      setRisks((prev) => [...prev, { ...riskForm, id: `rsk-${Date.now()}` }]);
      showToast(`Risiko ${riskForm.code} berhasil ditambahkan.`);
    }
    setRiskModalOpen(false);
  };

  const handleDeleteRisk = (id, code) => {
    setConfirmDialog({
      title: `Hapus Risiko ${code}?`,
      message: 'Data risiko beserta rencana mitigasi dan catatan reviunya akan dihapus permanen.',
      confirmLabel: 'Hapus Risiko',
      onConfirm: () => {
        setRisks((prev) => prev.filter((r) => r.id !== id));
        setConfirmDialog(null);
        showToast(`Risiko ${code} dihapus.`);
      },
    });
  };

  const handleUpdateRiskInline = (id, field, value) => {
    setRisks((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const handleSaveBulkRisks = (toInsert) => {
    setRisks((prev) => [...prev, ...toInsert]);
    showToast(`Berhasil menambahkan ${toInsert.length} risiko sekaligus ke Risk Register.`);
  };

  // ==========================================================================
  // DATA NAVIGASI & RENDER
  // ==========================================================================

  const navItems = useMemo(
    () => [
      { id: 'dashboard', label: 'Dasbor & Heatmap', icon: LayoutDashboard },
      { id: 'profile', label: 'Profil & Konteks', icon: Building2 },
      { id: 'checklist', label: 'Checklist Tata Kelola', icon: ClipboardCheck },
      { id: 'register', label: 'Risk Register', icon: FileSpreadsheet },
      { id: 'monitoring', label: 'Monitoring & Reviu', icon: Activity },
      ...(permissions.canAccessSettings
        ? [{ id: 'settings', label: 'Pengaturan Parameter', icon: Settings }]
        : []),
    ],
    [permissions.canAccessSettings]
  );

  const activeNavTitle = navItems.find((n) => n.id === activeTab)?.label || 'MR Mandiri';
  const activePresetLabel =
    settings.preset === 'custom'
      ? 'Kustom Manual'
      : MATRIX_PRESETS[settings.preset]?.name || 'Standar';

  if (!currentUser) {
    return (
      <LoginPage
        entityName={profile.entityName}
        onLogin={handleLogin}
        error={loginError}
      />
    );
  }

  if (printPreviewData) {
    return (
      <PrintPreview
        printPreviewData={printPreviewData}
        profile={profile}
        settings={settings}
        checklists={checklists}
        risks={risks}
        metrics={metrics}
        activePresetLabel={activePresetLabel}
        isSavingPdf={isSavingPdf}
        onClose={() => setPrintPreviewData(null)}
        onChangeOptions={() => {
          setPrintPreviewData(null);
          setPdfModalOpen(true);
        }}
        onExecutePdfExport={handleExecutePdfExport}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col md:flex-row font-sans transition-colors duration-200">
      <input
        type="file"
        accept=".json"
        ref={fileInputRef}
        onChange={handleRestoreJson}
        className="hidden"
      />

      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileMenuOpen={mobileMenuOpen}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapse}
        workspaces={workspaces}
        activeWorkspace={activeWorkspace}
        onSwitchWorkspace={handleSwitchWorkspace}
        onOpenWorkspaceModal={() => setWorkspaceModalOpen(true)}
        profile={profile}
        settings={settings}
        metrics={metrics}
        currentUser={currentUser}
        permissions={permissions}
        onOpenSelfPasswordModal={() => setSelfPwdModalOpen(true)}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col min-w-0 bg-[var(--bg-canvas)]">
        <Header
          activeTab={activeTab}
          activeNavTitle={activeNavTitle}
          profile={profile}
          settings={settings}
          metrics={metrics}
          permissions={permissions}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebarCollapse={toggleSidebarCollapse}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onBackupJson={handleBackupJson}
          onTriggerRestoreJson={() => fileInputRef.current?.click()}
          onExportExcel={handleExportExcel}
          onOpenPdfModal={openPdfModal}
          onOpenAddRiskModal={openAddRiskModal}
        />

        <main className="p-4 sm:p-6 flex-1 space-y-5 max-w-[1440px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              key={activeWorkspace.id}
              risks={risks}
              settings={settings}
              metrics={metrics}
              activePresetLabel={activePresetLabel}
              permissions={permissions}
              onNavigateMonitoring={(deadlineFilter) => {
                setActiveTab('monitoring');
                setMonDeadline(deadlineFilter);
              }}
              onNavigateSettingsMatrix={() => {
                setActiveTab('settings');
                setSettingsSubTab('matrix');
              }}
              onEditRisk={openEditRiskModal}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              profile={profile}
              permissions={permissions}
              onChangeProfile={setProfile}
              onAddObjective={handleAddObjective}
              onDeleteObjective={handleDeleteObjective}
            />
          )}

          {activeTab === 'checklist' && (
            <ChecklistView
              checklists={checklists}
              settings={settings}
              metrics={metrics}
              currentUser={currentUser}
              permissions={permissions}
              onAddChecklist={handleAddChecklist}
              onUpdateChecklist={handleUpdateChecklist}
              onDeleteChecklist={handleDeleteChecklist}
            />
          )}

          {activeTab === 'register' && (
            <RiskRegisterView
              risks={risks}
              settings={settings}
              currentUser={currentUser}
              permissions={permissions}
              onOpenBulkModal={() => setBulkModalOpen(true)}
              onOpenAddRiskModal={openAddRiskModal}
              onEditRisk={openEditRiskModal}
              onDeleteRisk={handleDeleteRisk}
            />
          )}

          {activeTab === 'monitoring' && (
            <MonitoringView
              risks={risks}
              settings={settings}
              metrics={metrics}
              permissions={permissions}
              monDeadline={monDeadline}
              onChangeMonDeadline={setMonDeadline}
              onUpdateRiskInline={handleUpdateRiskInline}
              onOpenEvalModal={setEvalModalRiskId}
            />
          )}

          {activeTab === 'settings' && permissions.canAccessSettings && (
            <SettingsView
              settingsSubTab={settingsSubTab}
              onChangeSubTab={setSettingsSubTab}
              settings={settings}
              risks={risks}
              users={users}
              currentUser={currentUser}
              onSelectPreset={handleSelectPreset}
              onMatrixCellChange={handleMatrixCellChange}
              onThresholdChange={handleThresholdChange}
              onLevelLabelChange={handleLevelLabelChange}
              onRiskAppetiteChange={handleRiskAppetiteChange}
              onScaleChange={handleScaleChange}
              onAddCategory={handleAddCategory}
              onEditCategory={handleEditCategory}
              onDeleteCategory={handleDeleteCategory}
              onUpdateRiskCodeConfig={handleUpdateRiskCodeConfig}
              onApplyCodeFormatToAll={handleApplyCodeFormatToAll}
              onAddUnit={handleAddUnit}
              onDeleteUnit={handleDeleteUnit}
              onChecklistWeightChange={handleChecklistWeightChange}
              onResetSettings={handleResetSettings}
              onStartNewEntity={handleStartNewEntity}
              onAddUser={handleAddUser}
              onOpenResetPassword={setResetPwdTarget}
              onDeleteUser={handleDeleteUser}
            />
          )}
        </main>
      </div>

      {/* MODALS */}
      {riskModalOpen && riskForm && (
        <RiskFormModal
          riskForm={riskForm}
          editingRiskId={editingRiskId}
          settings={settings}
          profile={profile}
          permissions={permissions}
          currentUser={currentUser}
          onChangeForm={setRiskForm}
          onGenerateNextCode={(cat, excludeId) =>
            generateNextRiskCode(risks, settings, cat, excludeId)
          }
          onSubmit={handleSaveRisk}
          onClose={() => setRiskModalOpen(false)}
        />
      )}

      {pdfModalOpen && (
        <PdfExportModal
          pdfType={pdfType}
          onChangePdfType={setPdfType}
          pdfOptions={pdfOptions}
          onChangePdfOptions={setPdfOptions}
          onFrequencyChange={handleFrequencyChange}
          onSubmit={handleLaunchPrintPreview}
          onClose={() => setPdfModalOpen(false)}
        />
      )}

      {bulkModalOpen && (
        <BulkImportModal
          profile={profile}
          settings={settings}
          risks={risks}
          permissions={permissions}
          currentUser={currentUser}
          onSaveBulkRisks={handleSaveBulkRisks}
          onToast={showToast}
          onClose={() => setBulkModalOpen(false)}
        />
      )}

      {evalModalRisk && (
        <LossEventModal
          risk={evalModalRisk}
          settings={settings}
          canEdit={permissions.canEditRtpProgress(evalModalRisk)}
          onUpdateActualResidual={handleUpdateActualResidual}
          onAddLossEvent={handleAddLossEvent}
          onDeleteLossEvent={handleDeleteLossEvent}
          onClose={() => setEvalModalRiskId(null)}
        />
      )}

      {workspaceModalOpen && permissions.isAdmin && (
        <WorkspaceModal
          workspaces={workspaces}
          activeWorkspaceId={activeWorkspace.id}
          onSwitchWorkspace={handleSwitchWorkspace}
          onDeleteWorkspace={handleDeleteWorkspace}
          onCreateWorkspace={handleCreateWorkspace}
          onClose={() => setWorkspaceModalOpen(false)}
        />
      )}

      <ResetPasswordModal
        targetUser={resetPwdTarget}
        onSave={handleSaveResetPassword}
        onClose={() => setResetPwdTarget(null)}
      />

      {selfPwdModalOpen && (
        <SelfPasswordModal
          onSave={handleSelfChangePassword}
          onClose={() => setSelfPwdModalOpen(false)}
        />
      )}

      <ConfirmDialog dialog={confirmDialog} onCancel={() => setConfirmDialog(null)} />

      <Toast toast={toast} />
    </div>
  );
}
