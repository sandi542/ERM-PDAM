# Panduan Pengembangan

## Perintah

```bash
npm install
npm run dev            # browser, data hanya di localStorage
npm run lint           # oxlint src electron e2e
npm test               # vitest run
npm run test:e2e       # build lalu jalankan tes E2E Electron (e2e/smoke.cjs) di folder sementara (dihapus otomatis)
npm run build          # build Vite ke dist/
npm run electron:test  # build lalu buka Electron
npm run electron:exe   # installer NSIS ke release/
```

Lingkungan yang dipakai: Windows, Node 26, React 19, Vite 8, Tailwind v4, Electron 45.

## Konvensi

- Bahasa UI, komentar, pesan commit: **Bahasa Indonesia**.
- Logika baru → hook di `src/hooks/` atau fungsi murni di `src/utils/` (+ tes `*.test.js` di sebelahnya). `App.jsx` hanya merangkai.
- Ubah data hanya lewat setter dari `useAppStorage` / `useActiveWorkspace`; autosave berjalan otomatis.
- Menambah field data: beri nilai bawaan di `defaults.js` dan, untuk `settings`, tangani di `normalizeSettings()` supaya data lama tetap terbaca.
- Format kode: tidak ada config Prettier di repo. Ikuti gaya file yang ada (kutip tunggal, titik koma, lebar ±100). **Jangan jalankan Prettier global** — default-nya mengubah seluruh file ke kutip ganda.
- Akhir baris: campuran CRLF/LF; git menormalkan. Saat mengedit lewat skrip, pertahankan akhir baris file aslinya.
- Tailwind v4: `@theme` / `@custom-variant` di `src/index.css` valid; peringatan VS Code dimatikan lewat `.vscode/settings.json` (lokal, tidak di-commit).

## Pengujian

- Unit test: `src/utils/*.test.js`, `src/constants/defaults.test.js`, `electron/backupUtils.test.js` (`npm test`).
- Tes E2E Electron: `e2e/smoke.cjs` (`npm run test:e2e`). Menjalankan build Vite lalu membuka Electron dengan `app.setPath('documents', tmp)` dan `app.setPath('userData', tmp)` di folder sementara (dihapus saat selesai, data asli aman). Menguji: login & modal wajib ganti password bawaan, penolakan password bawaan & migrasi hash `pbkdf2$`, login gagal/berhasil, navigasi semua menu sidebar tanpa error console, tambah risiko tersimpan ke `data.json`, validasi tambah akun (7 vs 8 karakter), audit trail, backup ke folder kedua (validasi path, Backup sekarang, dan penanganan folder offline), penyimpanan tetap cepat saat folder jaringan tak terjangkau (khusus Windows), serta ekspor Excel riwayat perubahan risiko (`.xlsx`). Durasi run bervariasi 10–35 detik karena proses Electron menunggu timeout jaringan sebelum keluar.
- Belum diuji otomatis: simpan PDF, export Excel Kertas Kerja MR (4 sheet), restore JSON.

## Peringatan lint yang diketahui (tidak memblokir)

- `ThemeContext.jsx` – only-export-components
- `WorkspaceModal.jsx` – `Date` dipanggil saat render
- `App.jsx` – setState di dalam effect (redirect tab Pengaturan)
- `useAppStorage.js` – akses ref saat render

## Backlog / ide

Prioritas kira-kira dari atas:
1. Tes E2E untuk simpan PDF, ekspor Excel Kertas Kerja MR (4 sheet), dan restore JSON.
2. Bereskan 4 peringatan lint yang diketahui.
3. Opsional: wajib ganti password yang lebih pendek dari 8 karakter saat login.

Tidak direncanakan (keputusan pemilik, 2026-12-14): code signing + auto-update installer, dan multi-pengguna bersamaan (server/DB). Jangan diusulkan atau dikerjakan tanpa diminta.
