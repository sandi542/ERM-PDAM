import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

export function ConfirmDialog({ dialog, onCancel }) {
  if (!dialog) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 print:hidden">
      <div className="bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-xl shadow-2xl max-w-md w-full p-5 space-y-4">
        <h4 className="font-semibold text-[var(--text-primary)] text-sm">{dialog.title}</h4>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{dialog.message}</p>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 text-xs font-medium ui-btn-secondary"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={dialog.onConfirm}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors"
          >
            {dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Toast({ toast }) {
  if (!toast) return null;

  return (
    <div
      className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border text-xs font-medium flex items-center gap-2 print:hidden ${
        toast.type === 'error'
          ? 'bg-red-600 border-red-500 text-white'
          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)]'
      }`}
    >
      {toast.type === 'error' ? (
        <AlertTriangle className="w-4 h-4 text-red-200 shrink-0" />
      ) : (
        <CheckCircle2 className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />
      )}
      <span>{toast.message}</span>
    </div>
  );
}
