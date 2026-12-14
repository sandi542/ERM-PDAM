# MR Mandiri

Aplikasi desktop manajemen risiko (register risiko, monitoring, checklist, dashboard, export Excel/PDF). Berjalan offline di Windows menggunakan React + Vite + Electron.

## Menjalankan

```bash
npm install
npm run dev            # mode pengembangan di browser
npm run electron:test  # build lalu buka sebagai aplikasi desktop
npm run electron:exe   # build installer Windows ke folder release/
```

## Login awal

| Username | Password    | Peran    |
|----------|-------------|----------|
| admin    | admin123    | Admin    |

Akun bawaan lain ada di `src/constants/defaults.js`. Akun yang masih memakai password bawaan wajib menggantinya saat login.

## Penyimpanan data

Di aplikasi desktop, data tersimpan otomatis ke `Documents\MR Mandiri\data.json`. Setiap hari salinan pertama disimpan ke `Documents\MR Mandiri\backup\data-YYYY-MM-DD.json` (30 hari terakhir). Untuk memulihkan, salin file backup menjadi `data.json` saat aplikasi tertutup.

Admin juga dapat mengaktifkan **Backup ke Folder Kedua** (misalnya folder OneDrive, folder jaringan, atau flashdisk) melalui **Pengaturan → Bobot Checklist & Data**. Salinan harian otomatis ditulis ke `<folder>\MR Mandiri Backup\data-YYYY-MM-DD.json` (30 hari terakhir), dan tombol **Backup sekarang** menyalin kondisi `data.json` saat ini langsung ke folder tersebut. Konfigurasi path disimpan khusus per komputer di `%APPDATA%\aplikasi-mr\config.json` (tidak ikut dalam `data.json`). Untuk memulihkan data dari folder kedua: tutup aplikasi, salin file `data-YYYY-MM-DD.json` terbaru dari `<folder>\MR Mandiri Backup\` ke `Documents\MR Mandiri\data.json`, lalu buka kembali aplikasi.

Data juga tetap disalin ke `localStorage`. Saat file belum ada (pertama kali update dari versi lama), data lama dari `localStorage` dipakai lalu otomatis ditulis ke file. Pada `npm run dev` (browser) hanya `localStorage` yang dipakai.

## Struktur

- `src/App.jsx` – susunan halaman; logika ada di hooks
- `src/components/` – tampilan (auth, layout, modals, print, views; sub-tab Pengaturan di `views/settings/`)
- `src/hooks/useAppStorage.js` – muat/simpan data
- `src/hooks/use*Actions.js`, `useAuth.js`, `usePdfExport.js` – handler per fitur (risiko, checklist, pengaturan, workspace, user, PDF, backup)
- `src/utils/` – perhitungan risiko & metrik dasbor, impor massal, export Excel
- `src/constants/defaults.js` – data dan pengaturan bawaan
- `electron/` – proses utama Electron dan simpan PDF

Cek kode: `npm run lint`, `npm test` (unit test perhitungan risiko, metrik dasbor, impor massal, hash password), dan `npm run test:e2e` (build lalu jalankan tes E2E Electron pada folder sementara tanpa menyentuh data pengguna).

Dokumentasi lanjutan (arsitektur, skema data, keamanan, konvensi, log perubahan): folder `docs/`. Petunjuk untuk AI agent: `AGENTS.md`.

Catatan rilis: lihat `release/release note.txt`.
