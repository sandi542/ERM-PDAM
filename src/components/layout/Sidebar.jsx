import React from 'react';
import {
  ShieldCheck,
  X,
  Settings,
  KeyRound,
  LogOut,
  Sun,
  Moon,
  ChevronsUpDown,
  LayoutDashboard,
  Building2,
  ClipboardCheck,
  FileSpreadsheet,
  Activity,
} from 'lucide-react';
import { APP_NAME, ROLE_META } from '../../constants/defaults';
import { useTheme } from '../../context/ThemeContext';

const MENU_GROUPS = [
  {
    title: 'Utama',
    items: [
      { id: 'dashboard', label: 'Dasbor', icon: LayoutDashboard },
      { id: 'register', label: 'Risk Register', icon: FileSpreadsheet },
      { id: 'monitoring', label: 'Monitoring', icon: Activity },
    ],
  },
  {
    title: 'Tata Kelola',
    items: [
      { id: 'profile', label: 'Profil & Konteks', icon: Building2 },
      { id: 'checklist', label: 'Checklist MR', icon: ClipboardCheck },
    ],
  },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  mobileMenuOpen,
  onCloseMobileMenu,
  collapsed,
  onToggleCollapse,
  workspaces,
  activeWorkspace,
  onSwitchWorkspace,
  onOpenWorkspaceModal,
  profile,
  metrics,
  currentUser,
  permissions,
  onOpenSelfPasswordModal,
  onLogout,
}) {
  const { isDark, toggleTheme } = useTheme();

  const initials = String(currentUser?.fullName || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <>
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] z-30 md:hidden print:hidden"
          onClick={onCloseMobileMenu}
        />
      )}

      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen shrink-0 bg-[var(--bg-canvas)] text-[var(--text-primary)] border-r border-[var(--border-subtle)] flex flex-col justify-between transition-all duration-200 print:hidden ${
          collapsed ? 'w-[232px] md:w-[64px]' : 'w-[232px]'
        } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        {/* Top: Clean Brand Header */}
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto overflow-x-hidden">
          <div className={`h-12 flex items-center border-b border-[var(--border-subtle)] ${collapsed ? 'md:justify-center px-3' : 'justify-between px-4'}`}>
            <button
              type="button"
              onClick={collapsed ? onToggleCollapse : permissions.isAdmin ? onOpenWorkspaceModal : undefined}
              title={
                collapsed
                  ? `${APP_NAME} — Perbesar Sidebar (Ctrl+B)`
                  : permissions.isAdmin
                  ? 'Kelola Entitas / Tahun'
                  : profile.entityName
              }
              className={`flex items-center gap-2.5 min-w-0 text-left ${
                collapsed || permissions.isAdmin ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              <div className="w-7 h-7 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className={`min-w-0 ${collapsed ? 'md:hidden' : ''}`}>
                <div className="font-semibold text-[13px] tracking-tight leading-none text-[var(--text-primary)] truncate">
                  {APP_NAME}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5 leading-none">
                  {profile.entityName}
                </div>
              </div>
            </button>

            <div className={`flex items-center gap-1 shrink-0 ${collapsed ? 'md:hidden' : ''}`}>
              {permissions.isAdmin && (
                <button
                  type="button"
                  onClick={onOpenWorkspaceModal}
                  title="Kelola Multi-Entitas / Tahun"
                  className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <ChevronsUpDown className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onCloseMobileMenu}
                className="md:hidden p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Workspace Switcher (hanya muncul bila ada >1 entitas & sidebar terbuka) */}
          {!collapsed && workspaces.length > 1 && (
            <div className="px-3 pt-3">
              <select
                value={activeWorkspace.id}
                onChange={(e) => onSwitchWorkspace(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-medium ui-input"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.profile.entityName} ({ws.profile.period})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Minimalist Navigation */}
          <nav className={`flex-1 ${collapsed ? 'px-2 py-4 space-y-4' : 'px-3 py-4 space-y-5'}`}>
            {MENU_GROUPS.map((group, gIdx) => (
              <div key={group.title} className="space-y-0.5">
                {collapsed && gIdx > 0 && (
                  <div className="hidden md:block mx-2 mb-3 border-t border-[var(--border-subtle)]" />
                )}
                <div
                  className={`px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]/80 ${
                    collapsed ? 'md:hidden' : ''
                  }`}
                >
                  {group.title}
                </div>

                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  const hasOverdue = item.id === 'monitoring' && metrics?.overdueCount > 0;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={collapsed ? item.label : undefined}
                      onClick={() => {
                        onSelectTab(item.id);
                        onCloseMobileMenu();
                      }}
                      className={`relative w-full flex items-center rounded-lg text-[13px] font-medium transition-colors ${
                        collapsed
                          ? 'md:justify-center md:px-0 md:py-2 justify-between px-2.5 py-2'
                          : 'justify-between px-2.5 py-2'
                      } ${
                        isActive
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-xs'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] border border-transparent'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive
                              ? 'text-[var(--accent-emerald)]'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        />
                        <span className={`truncate ${collapsed ? 'md:hidden' : ''}`}>
                          {item.label}
                        </span>
                      </span>

                      {hasOverdue && (
                        <>
                          <span
                            className={`px-1.5 py-0.5 min-w-[18px] text-center rounded-full bg-red-500 text-white text-[10px] font-mono font-semibold tabular-nums ${
                              collapsed ? 'md:hidden' : ''
                            }`}
                          >
                            {metrics.overdueCount}
                          </span>
                          {collapsed && (
                            <span className="hidden md:block absolute top-1.5 right-2 w-1.5 h-1.5 rounded-full bg-red-500" />
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom: Settings + Theme Toggle + Flat User Row */}
        <div
          className={`border-t border-[var(--border-subtle)] ${
            collapsed ? 'p-2 space-y-1' : 'p-3 space-y-1'
          }`}
        >
          {permissions.canAccessSettings && (
            <button
              type="button"
              title={collapsed ? 'Pengaturan' : undefined}
              onClick={() => {
                onSelectTab('settings');
                onCloseMobileMenu();
              }}
              className={`w-full flex items-center rounded-lg text-[13px] font-medium transition-colors ${
                collapsed
                  ? 'md:justify-center md:px-0 md:py-2 gap-2.5 px-2.5 py-2'
                  : 'gap-2.5 px-2.5 py-2'
              } ${
                activeTab === 'settings'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
            >
              <Settings
                className={`w-4 h-4 shrink-0 ${
                  activeTab === 'settings'
                    ? 'text-[var(--accent-emerald)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              />
              <span className={`truncate ${collapsed ? 'md:hidden' : ''}`}>Pengaturan</span>
            </button>
          )}

          {/* Single Minimal Theme Toggle Row */}
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Beralih ke Light Mode' : 'Beralih ke Dark Mode'}
            className={`w-full flex items-center rounded-lg text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors ${
              collapsed
                ? 'md:justify-center md:px-0 md:py-2 gap-2.5 px-2.5 py-2'
                : 'gap-2.5 px-2.5 py-2'
            }`}
          >
            {isDark ? (
              <Sun className="w-4 h-4 shrink-0 text-[var(--accent-emerald)]" />
            ) : (
              <Moon className="w-4 h-4 shrink-0" />
            )}
            <span className={`truncate ${collapsed ? 'md:hidden' : ''}`}>
              {isDark ? 'Mode Terang' : 'Mode Gelap'}
            </span>
          </button>

          {/* Compact User Row */}
          <div className="pt-2 mt-1 border-t border-[var(--border-subtle)]">
            {collapsed ? (
              <div className="hidden md:flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={onOpenSelfPasswordModal}
                  title={`${currentUser.fullName} — Ubah Password`}
                  className="w-8 h-8 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-emerald)] transition-colors"
                >
                  {initials}
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Keluar"
                  className="w-8 h-7 rounded-lg text-[var(--text-secondary)] hover:text-red-500 hover:bg-red-500/10 flex items-center justify-center transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : null}

            <div className={`flex items-center justify-between gap-2 px-1.5 py-1 ${collapsed ? 'md:hidden' : ''}`}>
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[11px] font-semibold text-[var(--text-primary)] shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p
                    className="text-xs font-medium text-[var(--text-primary)] truncate leading-tight"
                    title={currentUser.fullName}
                  >
                    {currentUser.fullName}
                  </p>
                  <p className="text-[10px] text-[var(--text-secondary)] truncate leading-tight mt-0.5">
                    {ROLE_META[currentUser.role]?.short || currentUser.role}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={onOpenSelfPasswordModal}
                  title="Ubah Password"
                  className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Keluar"
                  className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-red-500 hover:bg-red-500/10 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
