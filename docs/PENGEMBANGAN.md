# Panduan Pengembangan

## Perintah

```bash
npm install
npm run dev            # browser, data hanya di localStorage
npm run lint           # oxlint src electron
npm test               # vitest run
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

- Unit test: `src/utils/*.test.js`, `src/constants/defaults.test.js`.
- Belum ada tes otomatis untuk hooks dan alur UI. Uji manual/E2E yang pernah dipakai: jalankan Electron dengan `app.setPath('documents', <folder sementara>)` lalu kendalikan lewat `webContents.executeJavaScript` (login, klik menu, cek `data.json`). Skrip ini belum dimasukkan ke repo.
- Belum diuji ulang setelah refactor: simpan PDF, export Excel, restore JSON.

## Peringatan lint yang diketahui (tidak memblokir)

- `ThemeContext.jsx` – only-export-components
- `WorkspaceModal.jsx` – `Date` dipanggil saat render
- `App.jsx` – setState di dalam effect (redirect tab Pengaturan)
- `useAppStorage.js` – akses ref saat render

## Backlog / ide

Prioritas kira-kira dari atas:
1. Kunci tombol saat proses hashing (cegah klik ganda di login/ganti password).
2. Panjang minimal password lebih dari 4.
3. Tes E2E Electron di repo (smoke test menu + simpan data).
4. Enkripsi `data.json` dengan `safeStorage`.
5. Audit trail perubahan risiko.
6. Backup ke folder lain (jaringan/OneDrive).
7. Code signing + auto-update installer.
8. Multi-pengguna bersamaan (butuh server/DB — perubahan arsitektur besar).
