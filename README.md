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

Akun bawaan lain ada di `src/constants/defaults.js`. Segera ganti password setelah login pertama.

## Penyimpanan data

Data disimpan di `localStorage` Electron pada komputer pengguna. Gunakan menu backup JSON secara berkala; menghapus data aplikasi akan menghapus semua data risiko.

## Struktur

- `src/components/` – tampilan (auth, layout, modals, print, views)
- `src/hooks/useAppStorage.js` – muat/simpan data
- `src/utils/` – perhitungan risiko, impor massal, export Excel
- `src/constants/defaults.js` – data dan pengaturan bawaan
- `electron/` – proses utama Electron dan simpan PDF

Catatan rilis: lihat `release/release note.txt`.
