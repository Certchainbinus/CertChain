# CertChain

Web app mobile-first untuk menerbitkan dan memverifikasi ijazah serta transkrip berbasis blockchain.
Hash SHA-256 dokumen dicatat di smart contract, sehingga siapa pun bisa mengecek keasliannya tanpa menghubungi kampus.

Prototipe Fase 1: semua halaman sudah jalan dengan data contoh di browser (localStorage).
Hash PDF dan kode QR berfungsi sungguhan; transaksi wallet masih simulasi.
Rencana lengkap ada di [Plan.md](./Plan.md).

## Menjalankan di komputer

Butuh Node.js 18.17 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

## Akun demo

| Peran | Cara masuk |
| --- | --- |
| Lulusan | Tab **Lulusan**, email dan sandi sudah terisi, tekan **Masuk** |
| Kampus (issuer) | Tab **Kampus**, pilih wallet mana saja |
| Admin | Tautan **Masuk admin** di bawah layar Masuk |
| HRD (verifier) | Tanpa akun: **Pindai QR sertifikat** atau **Cek dengan ID sertifikat** |

Data tersimpan di browser masing-masing. Untuk mengembalikan data contoh: Admin, Sistem, **Atur ulang data demo**.

## Alur yang bisa dicoba

1. Masuk sebagai Kampus, terbitkan sertifikat dengan PDF apa saja.
2. Di Verifikasi, unggah PDF yang sama: hasilnya **Valid**. Ubah PDF sedikit saja: hasilnya **Tidak ditemukan**.
3. Pindai QR di halaman Sertifikat Terbit dengan kamera HP: langsung membuka halaman hasil verifikasi.
4. Cabut sertifikat di Daftar Sertifikat, lalu verifikasi lagi: hasilnya **Dicabut**.

## Deploy ke Vercel

1. Push repo ini ke GitHub.
2. Di vercel.com, pilih **Add New Project**, impor repo `certchain`.
3. Framework terdeteksi otomatis sebagai Next.js. Tekan **Deploy**.

Setiap push ke branch `main` akan ter-deploy otomatis.

## Struktur

```
app/          halaman (App Router), satu folder per route
components/   komponen bersama
lib/          tipe data, data contoh, utilitas
```

Bagian yang nanti diganti dengan smart contract ditandai komentar `Fase 2` di kode.
