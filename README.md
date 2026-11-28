# GATEOPS

**Personnel Presence & Movement Monitoring System**

Aplikasi web untuk memantau kehadiran personel, mencatat transaksi keluar dan kembali melalui QR Code di setiap gate, melacak lokasi GPS personel yang sedang berada di luar, serta menyediakan riwayat dan laporan PDF.

## Stack Teknologi

- **Framework**: Next.js 15 (App Router), React 19
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS v4, shadcn/ui, Radix UI
- **Database**: PostgreSQL 15+ (via Drizzle ORM)
- **Auth**: Argon2id password hashing, HttpOnly cookie sessions
- **QR**: jsQR (scan), qrcode (generate)
- **Maps**: Leaflet + react-leaflet (OpenStreetMap)
- **PDF**: @react-pdf/renderer
- **Testing**: Vitest (unit/integration), Playwright (E2E)
- **Package Manager**: pnpm 9
- **Runtime**: Node.js 22 LTS

## Prasyarat

- Node.js 22 LTS
- pnpm 9
- PostgreSQL 15+ (atau Docker untuk development lokal)

## Instalasi Lokal

```bash
# Clone repository
git clone <repository-url>
cd gateops

# Install dependencies
pnpm install

# Setup environment variables
cp .env.example .env.local
# Edit .env.local dengan nilai yang sesuai

# Start PostgreSQL (opsional, jika tidak pakai Vercel Postgres)
docker compose up -d

# Run database migrations
pnpm drizzle:migrate

# Start development server
pnpm dev
```

Aplikasi akan berjalan di `http://localhost:3000`.

## Variabel Lingkungan

| Variabel | Deskripsi |
|----------|-----------|
| `DATABASE_URL` | Koneksi PostgreSQL (otomatis dari Vercel Postgres integration) |
| `SESSION_SECRET` | String acak minimal 32 karakter (generate: `openssl rand -base64 32`) |
| `INITIAL_ADMIN_CODE` | Kode sekali pakai untuk setup Super Admin pertama |

## Perintah Developer

```bash
pnpm install          # Pasang dependencies
pnpm dev              # Jalankan development server
pnpm build            # Build production (termasuk migrasi)
pnpm start            # Jalankan production server
pnpm lint             # Lint code
pnpm typecheck        # TypeScript type checking
pnpm test             # Unit & integration tests
pnpm test:e2e         # E2E tests dengan Playwright
pnpm drizzle:generate # Generate migrasi baru
pnpm drizzle:migrate  # Jalankan migrasi
pnpm drizzle:studio   # Buka Drizzle Studio
```

## Deployment ke Vercel

1. Fork repository ini
2. Klik tombol **Deploy with Vercel** atau import di dashboard Vercel
3. Isi environment variables:
   - `SESSION_SECRET` (generate random string)
   - `INITIAL_ADMIN_CODE` (random string untuk setup)
4. Deploy - Database PostgreSQL akan dibuat otomatis via Vercel Marketplace
5. Setelah build selesai, buka `/setup` untuk membuat Super Admin pertama

## Struktur Proyek

```
gateops/
├── app/                    # Next.js App Router pages & API routes
│   ├── (publik)/          # Login, register, setup
│   ├── (app)/             # Authenticated pages per role
│   ├── setup/             # First Super Admin setup
│   └── api/               # Route handlers (scan, GPS, import, health)
├── components/
│   ├── ui/                # shadcn/ui components
│   ├── layout/            # Sidebar, navigation
│   └── providers.tsx      # React Query, Toast providers
├── server/
│   ├── auth/              # Session, crypto, authorization
│   ├── domain/            # Business logic (personnel, gate, activity, GPS, persit)
│   ├── db/                # Drizzle schema & client
│   └── audit/             # Audit logging
├── lib/                   # Shared utilities (format, constants, utils)
├── tests/
│   ├── unit/              # Vitest unit tests
│   ├── integration/       # Vitest integration tests
│   └── e2e/               # Playwright E2E tests
├── drizzle/               # SQL migrations
└── docs/
    └── production.md      # Production operations
```

## Role & Akses

| Fitur | Super Admin | Komandan | Personel | Persit |
|-------|-------------|----------|----------|--------|
| Dashboard Komando | ✓ | ✓ | | |
| Data Personel | ✓ | ✓ | | |
| Scan QR Keluar/Masuk | | | ✓ | |
| GPS Tracking | ✓ | ✓ | | |
| Riwayat & Laporan | ✓ | ✓ | ✓ (own) | |
| Keluarga (Persit) | ✓ | | | ✓ |
| Pengelolaan (Gate, Akun, Audit) | ✓ | | | |

## Fitur Utama

1. **Autentikasi** - Username/password, HttpOnly cookie, lockout 15 menit (non-Super Admin), rate limit IP
2. **Pendaftaran Personel** - Link publik yang bisa dinyalakan/matikan, persetujuan Super Admin
3. **Manajemen Personel** - CRUD, impor CSV (500 baris max)
4. **Gate & QR Code** - Token 256-bit, hanya hash tersimpan, regenerasi QR
5. **Transaksi Keluar/Masuk** - Scan QR, form tujuan/keperluan, atomic transaction
6. **GPS Tracking** - Otomatis aktif saat DI LUAR, interval 2 menit, status AKTIF/OFFLINE/TIDAK AKTIF
7. **Dashboard** - Komando (Super Admin/Komandan), Beranda (Personel), Keluarga (Persit)
8. **Riwayat & Laporan PDF** - Filter, paginasi, max 31 hari & 5000 baris
9. **Audit Log** - Append-only, trigger database, tidak bisa dihapus
10. **Setup** - Halaman `/setup` untuk Super Admin pertama

## Testing

```bash
# Unit & integration tests
pnpm test

# E2E tests (requires running dev server)
pnpm test:e2e
```

## CI/CD

GitHub Actions menjalankan pada setiap PR ke `main`:
1. Lint & format
2. TypeScript typecheck
3. Unit tests
4. Integration tests (Postgres container)
5. E2E tests (Playwright)
6. Build
7. Dependency audit

## Lisensi

Proprietary - Internal use only.