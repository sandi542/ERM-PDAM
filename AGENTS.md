# Petunjuk untuk AI Agent

MR Mandiri: aplikasi desktop ERM (manajemen risiko) offline untuk PDAM. React 19 + Vite + Tailwind v4 + Electron, data di satu file JSON. Pengguna berbahasa Indonesia — balas dan tulis commit dalam Bahasa Indonesia.

Baca sebelum mengubah kode:
- [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md) – struktur, API Electron, skema `data.json`
- [docs/KEAMANAN.md](docs/KEAMANAN.md) – password, peran, batasan keamanan
- [docs/PENGEMBANGAN.md](docs/PENGEMBANGAN.md) – perintah, konvensi, backlog
- [docs/CHANGELOG.md](docs/CHANGELOG.md) – riwayat perubahan; **tambahkan entri di "Belum dirilis" untuk setiap perubahan berarti**

Aturan penting:
- Setelah mengubah kode: `npm run lint`, `npm test`, `npm run build` harus lulus.
- Jangan merusak data pengguna: perubahan skema harus tetap bisa membaca `data.json` lama (lihat `normalizeSettings`, migrasi di `useAppStorage`).
- Jangan jalankan Prettier global (mengubah gaya seluruh file).
- Push ke GitHub hanya setelah pengguna menyetujui.
