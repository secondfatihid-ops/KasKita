# KasKita Web

Frontend berbasis Next.js App Router dan TypeScript.

## Menjalankan lokal

```powershell
cd frontend/next_web
npm install
Copy-Item .env.example .env.local
npm run dev
```

Atur `NEXT_PUBLIC_API_URL` di `.env.local` ke URL dasar API, termasuk `/api`, misalnya `http://localhost:5000/api`. Daftarkan origin web (misalnya `http://localhost:3000`) pada `CORS_ORIGINS` backend.

## Pemeriksaan

```powershell
npm run lint
npm run build
```

Login menggunakan akun owner atau kasir yang sudah terdaftar. Registrasi publik membuat akun kasir. Sesi browser disimpan sebagai Bearer token di `localStorage`; jangan menyimpan rahasia backend pada variabel `NEXT_PUBLIC_*`.
