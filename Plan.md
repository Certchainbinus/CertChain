# Plan Frontend CertChain

## 1. Pilihan teknologi

| Bagian | Pilihan | Alasan |
| --- | --- | --- |
| Framework | Next.js 14 (App Router) + React 18 | Routing per halaman, mudah deploy ke Vercel |
| Bahasa | TypeScript | Tipe data sertifikat dan transaksi lebih aman |
| Styling | Satu file `app/globals.css` dengan CSS variables | Mengikuti token warna dari desain UI, mendukung mode gelap |
| Blockchain | ethers.js v6 + MetaMask | Koneksi wallet dan pemanggilan smart contract di Sepolia |
| Hash dokumen | Web Crypto API (SHA-256) | Hash dihitung di browser, file tidak dikirim ke blockchain |
| Kode QR | qrcode (generate), jsQR (pindai) | Membuat QR sertifikat dan membaca QR dari kamera atau gambar |
| Hosting | GitHub + Vercel | Push ke `main` otomatis ter-deploy |

## 2. Detail aplikasi

CertChain adalah web app responsif (tampilan HP dan tampilan website di laptop) untuk menerbitkan dan memverifikasi ijazah atau transkrip. Hash SHA-256 setiap dokumen dicatat di smart contract, sehingga siapa pun bisa mengecek keasliannya tanpa menghubungi kampus.

| Peran | Cara masuk | Fitur utama |
| --- | --- | --- |
| Verifier (HRD) | Tanpa akun | Pindai QR, cek ID sertifikat, unggah PDF, lihat hasil dan riwayat transaksi |
| Issuer (staf kampus) | Wallet yang disetujui admin | Terbitkan sertifikat, daftar sertifikat, cabut sertifikat, log penerbitan |
| Holder (lulusan) | Email dan kata sandi | Lihat sertifikat, bagikan QR dan tautan, riwayat verifikasi |
| Admin platform | Wallet admin | Setujui institusi, kelola pengguna, log transaksi, pengaturan sistem |

Status sertifikat: **Valid**, **Dicabut**, **Tidak ditemukan**.

## 3. Halaman dan route

| Route | Halaman | Backlog |
| --- | --- | --- |
| `/` | Masuk (Lulusan, Kampus) + verifikasi tanpa akun | B04, B10 |
| `/scan` | Pindai QR | B17 |
| `/verify` | Verifikasi dengan ID atau PDF | B18, B19 |
| `/v/[id]` | Hasil verifikasi | B20 |
| `/v/[id]/history` | Riwayat dan detail transaksi | B20 |
| `/info` | Cara kerja dan FAQ | B21 |
| `/register` | Daftarkan institusi | B25 |
| `/issuer` | Beranda issuer | B06 |
| `/issuer/issue` | Isi data, tinjau, tanda tangan wallet | B06, B07, B08 |
| `/issuer/issued/[id]` | Sertifikat terbit | B09 |
| `/issuer/certificates` | Daftar sertifikat dan pencabutan | B14 |
| `/issuer/log` | Log penerbitan | B15 |
| `/holder` | Beranda lulusan | B22 |
| `/holder/certificate/[id]` | Detail sertifikat | B22 |
| `/holder/share` | Bagikan QR dan tautan | B23 |
| `/holder/history` | Riwayat verifikasi | B24 |
| `/admin` | Beranda admin | B29 |
| `/admin/institutions` | Kelola institusi | B25 |
| `/admin/users` | Kelola pengguna | B26 |
| `/admin/transactions` | Log transaksi blockchain | B27 |
| `/admin/settings` | Pengaturan sistem | B28 |
| `/profile` | Profil dan wallet | B11 |

## 4. Struktur folder

```
certchain/
├─ app/
│  ├─ page.tsx                 # Masuk
│  ├─ scan/page.tsx
│  ├─ verify/page.tsx
│  ├─ v/[id]/page.tsx
│  ├─ v/[id]/history/page.tsx
│  ├─ issuer/...               # halaman issuer
│  ├─ holder/...               # halaman lulusan
│  ├─ admin/...                # halaman admin
│  ├─ globals.css
│  └─ layout.tsx               # font dan AppProvider
├─ components/
│  ├─ AppProvider.tsx          # state aplikasi, modal wallet, toast, tab bar
│  ├─ RoleGate.tsx             # membatasi halaman sesuai peran
│  ├─ TabBar.tsx
│  ├─ WalletModal.tsx
│  ├─ CertificateView.tsx
│  └─ ui.tsx                   # Icon, Tag, DL, Header, Tabs, Field, Steps, QrImg
├─ lib/
│  ├─ store.ts                 # data contoh + localStorage (fase 1)
│  ├─ utils.ts                 # SHA-256, format tanggal, konstanta
│  ├─ types.ts                 # Certificate, Institution, Tx, VerificationLog
│  └─ contract.ts              # ethers.js + ABI (dibuat di fase 2)
├─ public/
└─ .env.local                  # NEXT_PUBLIC_CONTRACT_ADDRESS, NEXT_PUBLIC_RPC_URL
```

## 5. Model data

```ts
type CertStatus = 'valid' | 'dicabut';

interface Certificate {
  id: string;            // CERT-2026-001
  docHash: string;       // SHA-256 hex
  name: string; nim: string; email: string;
  program: string; type: 'Ijazah' | 'Transkrip';
  graduatedAt: string; issuedAt: string;
  issuer: string;        // alamat wallet penerbit
  status: CertStatus; revokedAt?: string; reason?: string;
  txHash: string; block: number;
}
```

## 6. Tahap pengerjaan

**Fase 1: Frontend dengan data mock (selesai)**
- [x] Buat semua halaman sesuai desain UI dan route di atas
- [x] Simpan data contoh di `lib/store.ts` (localStorage)
- [x] Hash PDF asli dengan Web Crypto, simulasi transaksi wallet
- [x] Generate QR berisi tautan `/v/[id]` dan baca QR dari kamera atau gambar

**Fase 2: Hubungkan ke blockchain**
- [ ] Deploy `CertChain.sol` ke Sepolia (B01–B03)
- [ ] Ganti fungsi di `lib/store.ts` dengan pemanggilan `lib/contract.ts`
- [ ] Login wallet sungguhan dengan MetaMask (B04)

**Fase 3: Backend dan deploy**
- [ ] API untuk data off-chain (profil, PDF, log)
- [ ] Push ke GitHub, hubungkan repo ke Vercel
- [ ] Isi environment variable di Vercel, lalu uji alur penuh (B32)

## 7. Deploy ke Vercel

1. Buat repo GitHub `certchain`, push kode ke branch `main`.
2. Di Vercel, pilih **Add New Project**, impor repo tersebut.
3. Framework terdeteksi otomatis sebagai Next.js.
4. Tambahkan `NEXT_PUBLIC_CONTRACT_ADDRESS` dan `NEXT_PUBLIC_RPC_URL` di Environment Variables.
5. Deploy. Tautan verifikasi di QR memakai domain Vercel, misalnya `https://certchain.vercel.app/v/CERT-2026-001`.
