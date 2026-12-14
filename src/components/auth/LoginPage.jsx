import React, { useState } from 'react';
import { useBusy } from '../../hooks/useBusy';
import {
  ShieldCheck,
  WifiOff,
  Lock,
  AlertTriangle,
  Eye,
  EyeOff,
  Sun,
  Moon,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { APP_NAME, APP_VERSION } from '../../constants/defaults';
import LoginBackground from './LoginBackground';

export default function LoginPage({ entityName, onLogin, error }) {
  const { isDark, toggleTheme } = useTheme();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, runBusy] = useBusy();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await runBusy(() => onLogin(username, password));
    if (ok) {
      setPassword('');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col items-center justify-center p-4 font-sans relative overflow-hidden transition-colors duration-200">
      {/* Latar Belakang Dinamis & Interaktif */}
      <LoginBackground />

      {/* Theme Toggle Floating Top-Right */}
      <button
        type="button"
        onClick={toggleTheme}
        title={isDark ? 'Beralih ke Light Mode' : 'Beralih ke Dark Mode'}
        className="fixed top-4 right-4 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)]/85 backdrop-blur-md border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors shadow-xs"
      >
        {isDark ? (
          <>
            <Sun className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
            <span>Light</span>
          </>
        ) : (
          <>
            <Moon className="w-3.5 h-3.5" />
            <span>Dark</span>
          </>
        )}
      </button>

      {/* Glassmorphic Minimalist Login Card */}
      <div className="relative z-10 w-full max-w-[400px] rounded-2xl bg-[var(--bg-surface)]/88 backdrop-blur-xl border border-[var(--border-subtle)] shadow-xl overflow-hidden">
        <div className="p-6 pb-5 border-b border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center shadow-xs shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold tracking-tight text-[var(--text-primary)] leading-tight">
                  {APP_NAME}
                </h1>
                <span className="px-1.5 py-0.5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[10px] font-mono font-semibold text-[var(--text-secondary)] tabular-nums">
                  v{APP_VERSION}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                {entityName || 'Manajemen Risiko Mandiri'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--accent-emerald-bg)] text-[var(--accent-emerald)] border border-emerald-500/25">
              <WifiOff className="w-3 h-3" />
              100% Offline
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
              <Lock className="w-3 h-3" />
              Akses Berbasis Peran
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-300 font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Username
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder="Masukkan username..."
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm ui-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Masukkan password..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 pr-10 text-sm ui-input"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 text-sm font-medium ui-btn-primary shadow-xs cursor-pointer"
          >
            {busy ? 'Memproses…' : 'Masuk ke Aplikasi'}
          </button>
        </form>
      </div>

      <p className="relative z-10 mt-4 text-[11px] font-mono text-[var(--text-secondary)] tabular-nums">
        {APP_NAME} v{APP_VERSION} &bull; Aplikasi Manajemen Risiko Mandiri BPKP
      </p>
    </div>
  );
}
