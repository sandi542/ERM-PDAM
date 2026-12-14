import React from 'react';

export default function ScalesTab({ settings, onScaleChange }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="ui-card p-5">
        <h4 className="font-semibold text-sm text-[var(--text-primary)] mb-1">
          Skala Kemungkinan (1–5)
        </h4>
        <p className="text-xs text-[var(--text-secondary)] mb-4">
          Label &amp; kriteria frekuensi/persentase ini tampil sebagai panduan di Risk Register.
        </p>
        <div className="space-y-2.5">
          {settings.probabilityScale.map((row) => (
            <div
              key={row.level}
              className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 space-y-2"
            >
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                  {row.level}
                </span>
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) => onScaleChange('prob', row.level, 'label', e.target.value)}
                  className="flex-1 px-2.5 py-1 text-xs font-semibold ui-input"
                />
              </div>
              <input
                type="text"
                value={row.desc}
                onChange={(e) => onScaleChange('prob', row.level, 'desc', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs ui-input"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="ui-card p-5">
        <h4 className="font-semibold text-sm text-[var(--text-primary)] mb-1">
          Skala Dampak (1–5)
        </h4>
        <p className="text-xs text-[var(--text-secondary)] mb-4">
          Sesuaikan nominal kerugian keuangan (Rp), gangguan layanan, atau dampak reputasi.
        </p>
        <div className="space-y-2.5">
          {settings.impactScale.map((row) => (
            <div
              key={row.level}
              className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 space-y-2"
            >
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[var(--accent-emerald)] text-white font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                  {row.level}
                </span>
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) => onScaleChange('impact', row.level, 'label', e.target.value)}
                  className="flex-1 px-2.5 py-1 text-xs font-semibold ui-input"
                />
              </div>
              <input
                type="text"
                value={row.desc}
                onChange={(e) => onScaleChange('impact', row.level, 'desc', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs ui-input"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
