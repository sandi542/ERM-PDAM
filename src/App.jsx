import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  Building2,
  ClipboardCheck,
  FileSpreadsheet,
  Activity,
  Settings,
} from 'lucide-react';
import { MATRIX_PRESETS } from './constants/defaults';
import { generateNextRiskCode } from './utils/riskHelpers';
import { computeMetrics } from './utils/metrics';
import { useAppStorage } from './hooks/useAppStorage';
import { useActiveWorkspace } from './hooks/useActiveWorkspace';
import { useNotifications } from './hooks/useNotifications';
import { useSidebarCollapse } from './hooks/useSidebarCollapse';
import { useAuth } from './hooks/useAuth';
import { usePdfExport } from './hooks/usePdfExport';
import { useWorkspaceActions } from './hooks/useWorkspaceActions';
import { useSettingsActions } from './hooks/useSettingsActions';
import { useRiskActions } from './hooks/useRiskActions';
import { useChecklistActions } from './hooks/useChecklistActions';
import { useBackupActions } from './hooks/useBackupActions';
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
import AuditLogModal from './components/modals/AuditLogModal';

export default function App() {
  const { workspaces, setWorkspaces, activeWorkspaceId, setActiveWorkspaceId, users, setUsers } =
    useAppStorage();

  const { toast, showToast, confirmDialog, setConfirmDialog } = useNotifications();

  const {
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
  } = useAuth({ users, setUsers, showToast, setConfirmDialog });

  const {
    activeWorkspace,
    profile,
    settings,
    checklists,
    risks,
    setProfile,
    setSettings,
    setChecklists,
    setRisks,
    auditLog,
    setAuditLog,
  } = useActiveWorkspace(workspaces, setWorkspaces, activeWorkspaceId, currentUser);

  const metrics = useMemo(
    () => computeMetrics(risks, checklists, settings),
    [risks, checklists, settings]
  );

  // Navigasi & Filter lintas halaman
  const [activeTab, setActiveTab] = useState('dashboard');
  const [settingsSubTab, setSettingsSubTab] = useState('matrix');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, toggleSidebarCollapse] = useSidebarCollapse();
  const [monDeadline, setMonDeadline] = useState('ALL');

  // Modal yang dibuka langsung dari App
  const [selfPwdModalOpen, setSelfPwdModalOpen] = useState(false);
  const [resetPwdTarget, setResetPwdTarget] = useState(null);
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [auditLogOpen, setAuditLogOpen] = useState(false);
  const fileInputRef = useRef(null);

  const {
    pdfModalOpen,
    setPdfModalOpen,
    pdfType,
    setPdfType,
    pdfOptions,
    setPdfOptions,
    printPreviewData,
    setPrintPreviewData,
    isSavingPdf,
    resetPdfOptions,
    openPdfModal,
    handleFrequencyChange,
    handleLaunchPrintPreview,
    handleExecutePdfExport,
  } = usePdfExport({ profile, settings, metrics, currentUser, showToast });

  const { handleSwitchWorkspace, handleCreateWorkspace, handleDeleteWorkspace } =
    useWorkspaceActions({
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
    });

  const {
    handleAddObjective,
    handleDeleteObjective,
    handleSelectPreset,
    handleMatrixCellChange,
    handleThresholdChange,
    handleLevelLabelChange,
    handleRiskAppetiteChange,
    handleScaleChange,
    handleAddCategory,
    handleEditCategory,
    handleDeleteCategory,
    handleUpdateRiskCodeConfig,
    handleApplyCodeFormatToAll,
    handleAddUnit,
    handleDeleteUnit,
    handleChecklistWeightChange,
    handleResetSettings,
    handleStartNewEntity,
  } = useSettingsActions({
    settings,
    setSettings,
    risks,
    setRisks,
    setProfile,
    setChecklists,
    resetPdfOptions,
    showToast,
    setConfirmDialog,
  });

  const {
    riskModalOpen,
    setRiskModalOpen,
    editingRiskId,
    riskForm,
    setRiskForm,
    evalModalRisk,
    setEvalModalRiskId,
    openAddRiskModal,
    openEditRiskModal,
    handleSaveRisk,
    handleDeleteRisk,
    handleUpdateRiskInline,
    handleSaveBulkRisks,
    handleUpdateActualResidual,
    handleAddLossEvent,
    handleDeleteLossEvent,
  } = useRiskActions({
    profile,
    settings,
    risks,
    setRisks,
    currentUser,
    permissions,
    showToast,
    setConfirmDialog,
  });

  const { handleUpdateChecklist, handleAddChecklist, handleDeleteChecklist } =
    useChecklistActions({ setChecklists, showToast, setConfirmDialog });

  const { handleBackupJson, handleRestoreJson, handleExportExcel } = useBackupActions({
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
  });

  // Pastikan non-admin tidak tertahan di tab Pengaturan Parameter
  useEffect(() => {
    if (currentUser && activeTab === 'settings' && !permissions.canAccessSettings) {
      setActiveTab('dashboard');
    }
  }, [currentUser, activeTab, permissions.canAccessSettings]);

  const handleLogin = async (username, password) => {
    const ok = await login(username, password);
    if (ok) setActiveTab('dashboard');
    return ok;
  };

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    setActiveTab('dashboard');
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
          onOpenAuditLog={() => setAuditLogOpen(true)}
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

      {(selfPwdModalOpen || mustChangePassword) && (
        <SelfPasswordModal
          forced={mustChangePassword}
          onSave={handleSelfChangePassword}
          onClose={mustChangePassword ? handleLogout : () => setSelfPwdModalOpen(false)}
        />
      )}

      {auditLogOpen && (
        <AuditLogModal
          auditLog={auditLog}
          profile={profile}
          showToast={showToast}
          onClose={() => setAuditLogOpen(false)}
        />
      )}

      <ConfirmDialog dialog={confirmDialog} onCancel={() => setConfirmDialog(null)} />

      <Toast toast={toast} />
    </div>
  );
}
