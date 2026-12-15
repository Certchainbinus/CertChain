# Plan Frontend CertChain

## 1. Pilihan teknologi

| Bagian | Pilihan | Alasan |
| --- | --- | --- |
| Framework | Next.js 14 (App Router) + React 18 | Routing per halaman, mudah deploy ke Vercel |
| Bahasa | TypeScript | Tipe data sertifikat dan transaksi lebih aman |
| Styling | Satu file `app/globals.css` dengan CSS variables | Mengikuti token warna dari desain UI, mendukung mode gelap |
| Blockchain | MetaMask (EIP-1193) + RPC publik Sepolia | Kirim transaksi lewat MetaMask, baca kontrak tanpa wallet; ABI ditulis sendiri di `lib/chain.ts` tanpa library tambahan |
| Hash dokumen | Web Crypto API (SHA-256) | Hash dihitung di browser, file tidak dikirim ke blockchain |
| Kode QR | qrcode (generate), jsQR (pindai) | Membuat QR sertifikat dan membaca QR dari kamera atau gambar |
| Hosting | GitHub + Vercel | Website di-deploy dari branch `main` |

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

| Route | Halaman | Backlog (lihat dokumentasi, bab XIII) |
| --- | --- | --- |
| `/` | Masuk (Lulusan, Kampus) + verifikasi tanpa akun | B02, B08 |
| `/scan` | Pindai QR | B07 |
| `/verify` | Verifikasi dengan ID atau PDF | B08 |
| `/v/[id]` | Hasil verifikasi | B09 |
| `/v/[id]/history` | Riwayat dan detail transaksi | B09 |
| `/info` | Cara kerja dan FAQ | - |
| `/register` | Daftarkan institusi | B11 |
| `/issuer` | Beranda issuer | B03 |
| `/issuer/issue` | Isi data, tinjau, tanda tangan wallet | B03, B04 |
| `/issuer/issued/[id]` | Sertifikat terbit | B05 |
| `/issuer/certificates` | Daftar sertifikat dan pencabutan | B06 |
| `/issuer/log` | Log penerbitan | B06 |
| `/holder` | Beranda lulusan | B10 |
| `/holder/certificate/[id]` | Detail sertifikat | B10 |
| `/holder/share` | Bagikan QR dan tautan | B10 |
| `/holder/history` | Riwayat verifikasi | B10 |
| `/admin` | Beranda admin | B12 |
| `/admin/institutions` | Kelola institusi | B11 |
| `/admin/users` | Kelola pengguna | B12 |
| `/admin/transactions` | Log transaksi blockchain | B12 |
| `/admin/settings` | Pengaturan sistem | B12 |
| `/profile` | Profil dan wallet | B02 |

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
│  ├─ store.ts                 # data off-chain + data contoh di localStorage
│  ├─ chain.ts                 # MetaMask, RPC Sepolia, ABI kontrak CertChain
│  ├─ pdf.ts                   # ubah foto menjadi PDF di browser
│  ├─ utils.ts                 # SHA-256, format tanggal, konstanta
│  └─ types.ts                 # Certificate, Institution, Tx, VerificationLog
├─ contracts/
│  └─ CertChain.sol
└─ .env.local                  # NEXT_PUBLIC_CERTCHAIN_ADDRESS, NEXT_PUBLIC_SEPOLIA_RPC (opsional)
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
  onchain?: boolean;     // true jika dicatat di kontrak Sepolia
}
```

## 6. Tahap pengerjaan

**Fase 1: Frontend dengan data mock (selesai)**
- [x] Buat semua halaman sesuai desain UI dan route di atas
- [x] Simpan data contoh di `lib/store.ts` (localStorage)
- [x] Hash PDF asli dengan Web Crypto, simulasi transaksi wallet
- [x] Generate QR berisi tautan `/v/[id]` dan baca QR dari kamera atau gambar

**Fase 2: Hubungkan ke blockchain**
- [x] Login wallet sungguhan dengan MetaMask dan cek `isIssuer` ke kontrak (B02)
- [x] Penerbitan, pencabutan, dan verifikasi lewat `lib/chain.ts`, mode demo tetap tersedia (B04, B06, B08, B09)
- [x] Deploy `CertChain.sol` ke Sepolia, verifikasi kodenya di Etherscan, dan isi alamatnya di `lib/chain.ts` (B01), alamat `0xe3307b8d36a3ac7c3dc9e918f1e2889f6124f7f7`
- [ ] Kelola wallet penerbit dan jeda penerbitan dari halaman admin (`addIssuer`, `removeIssuer`, `setPaused`) (B11, B12)

**Fase 3: Backend dan deploy**
- [x] Push ke GitHub dan deploy ke Vercel
- [ ] API untuk data off-chain (profil, PDF, log) dan login lulusan di backend
- [x] Uji terbit, cabut, dan verifikasi di Sepolia lewat website yang sudah di-deploy
- [ ] Ukur waktu verifikasi di Sepolia (T32)

## 7. Deploy ke Vercel

1. Buat repo GitHub `certchain`, push kode ke branch `main`.
2. Di Vercel, pilih **Add New Project**, impor repo tersebut.
3. Framework terdeteksi otomatis sebagai Next.js.
4. Opsional: tambahkan `NEXT_PUBLIC_CERTCHAIN_ADDRESS` di Environment Variables jika alamat kontrak tidak ditulis di `lib/chain.ts`.
5. Deploy. Tautan verifikasi di QR memakai domain Vercel, misalnya `https://certchain.vercel.app/v/CERT-2026-001`.
