import React from 'react';
import { Layers, Sliders, Tags, Settings, KeyRound } from 'lucide-react';
import { APP_NAME, APP_VERSION } from '../../constants/defaults';
import MatrixTab from './settings/MatrixTab';
import ScalesTab from './settings/ScalesTab';
import MasterDataTab from './settings/MasterDataTab';
import WeightsTab from './settings/WeightsTab';
import UsersTab from './settings/UsersTab';

const SUB_TABS = [
  { id: 'matrix', label: 'Matriks & Level Risiko', icon: Layers, Component: MatrixTab },
  { id: 'scales', label: 'Skala Kemungkinan & Dampak', icon: Sliders, Component: ScalesTab },
  { id: 'master', label: 'Kategori, Unit & Kode', icon: Tags, Component: MasterDataTab },
  { id: 'weights', label: 'Bobot Checklist & Data', icon: Settings, Component: WeightsTab },
  { id: 'users', label: 'Manajemen Pengguna', icon: KeyRound, Component: UsersTab },
];

// Props selain settingsSubTab/onChangeSubTab diteruskan ke komponen sub-tab yang aktif
export default function SettingsView(props) {
  const { settingsSubTab, onChangeSubTab } = props;
  const ActiveTab = SUB_TABS.find((st) => st.id === settingsSubTab)?.Component;

  return (
    <div className="space-y-5">
      {/* Sub-Tab Segmented Navigation + App Version Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)]">
          {SUB_TABS.map((st) => {
            const Icon = st.icon;
            const active = settingsSubTab === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onChangeSubTab(st.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    active ? 'text-[var(--accent-emerald)]' : 'text-[var(--text-secondary)]'
                  }`}
                />
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-emerald)]" />
          <span className="text-[var(--text-secondary)]">{APP_NAME}</span>
          <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
            v{APP_VERSION}
          </span>
        </div>
      </div>

      {ActiveTab && <ActiveTab {...props} />}
    </div>
  );
}
