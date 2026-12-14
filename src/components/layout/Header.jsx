import React, { useEffect, useState } from 'react';
import {
  Menu,
  Download,
  Upload,
  FileDown,
  Printer,
  ChevronRight,
  Plus,
  PanelLeft,
  History,
} from 'lucide-react';

const TAB_CATEGORY_MAP = {
  dashboard: 'Operasional',
  register: 'Operasional',
  monitoring: 'Operasional',
  profile: 'Tata Kelola',
  checklist: 'Tata Kelola',
  settings: 'Sistem',
};

function formatRealtimeClock(date) {
  try {
    const dayDate = date
      .toLocaleDateString('id-ID', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      })
      .toUpperCase();
    const time = date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    return `${dayDate} · ${time}`;
  } catch {
    return date.toISOString().slice(0, 16);
  }
}

export default function Header({
  activeTab,
  activeNavTitle,
  profile,
  settings,
  metrics,
  permissions,
  sidebarCollapsed,
  onToggleSidebarCollapse,
  onOpenMobileMenu,
  onOpenAuditLog,
  onBackupJson,
  onTriggerRestoreJson,
  onExportExcel,
  onOpenPdfModal,
  onOpenAddRiskModal,
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const categoryLabel = TAB_CATEGORY_MAP[activeTab] || 'MR Mandiri';

  return (
    <header className="sticky top-0 z-20 bg-[var(--bg-surface)]/95 backdrop-blur-sm border-b border-[var(--border-subtle)] print:static print:border-b-2 print:border-slate-800">
      {/* Row 1: Top Utility Bar (Breadcrumb + Live Clock + Quick Export Icons) */}
      <div className="px-4 sm:px-6 h-12 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0 text-xs">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="md:hidden p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] print:hidden"
          >
            <Menu className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleSidebarCollapse}
            title={
              sidebarCollapsed ? 'Perbesar Sidebar (Ctrl+B)' : 'Kecilkan Sidebar (Ctrl+B)'
            }
            className="hidden md:inline-flex p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors print:hidden shrink-0"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
          <nav className="flex items-center gap-1.5 text-xs truncate">
            <span className="text-[var(--text-secondary)] hidden sm:inline">{categoryLabel}</span>
            <ChevronRight className="w-3.5 h-3.5 text-[var(--text-secondary)]/60 hidden sm:inline shrink-0" />
            <span className="font-medium text-[var(--text-primary)] truncate">
              {activeNavTitle}
            </span>
          </nav>
        </div>

        <div className="flex items-center gap-2 print:hidden shrink-0">
          {/* Real-time Status & Clock Pill */}
          <div className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-emerald)]" />
            <span>{formatRealtimeClock(now)}</span>
          </div>

          <button
            type="button"
            onClick={onOpenAuditLog}
            title="Riwayat Perubahan Risiko"
            aria-label="Riwayat Perubahan Risiko"
            className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <History className="w-3.5 h-3.5" />
          </button>

          {permissions.canBackupRestore && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onBackupJson}
                title="Backup JSON"
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onTriggerRestoreJson}
                title="Restore JSON"
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Page Title, 1-Line Summary Metrics & Primary Action Bar */}
      <div className="px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] leading-tight">
            {activeNavTitle}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1 tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>
              {profile.entityName} ({profile.period})
            </span>
            <span className="opacity-40">&bull;</span>
            <span className="font-mono">
              {metrics.totalRisks} risiko
            </span>
            <span className="opacity-40">&bull;</span>
            <span className="font-mono">
              {metrics.aboveAppetite} wajib mitigasi (&ge;{settings.riskAppetite})
            </span>
            <span className="opacity-40 hidden sm:inline">&bull;</span>
            <span className="font-mono hidden sm:inline">
              {metrics.rtpProgress}% RTP selesai
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium ui-btn-secondary"
          >
            <FileDown className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
            <span>Ekspor Excel</span>
          </button>
          <button
            type="button"
            onClick={onOpenPdfModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium ui-btn-secondary"
          >
            <Printer className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
            <span>Cetak PDF</span>
          </button>
          {permissions.canAddRisk && (
            <button
              type="button"
              onClick={onOpenAddRiskModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium ui-btn-primary shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Risiko</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
