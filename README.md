# CertChain

Web app untuk menerbitkan dan memverifikasi ijazah serta transkrip berbasis blockchain.
Tampilannya menyesuaikan layar: di HP memakai tab bar di bawah, di laptop atau komputer (lebar 960 px ke atas) memakai tata letak website dengan menu samping dan tabel.
Hash SHA-256 dokumen dicatat di smart contract, sehingga siapa pun bisa mengecek keasliannya tanpa menghubungi kampus.

Semua halaman sudah berjalan dengan data contoh di browser (localStorage), dan hash PDF serta kode QR berfungsi sungguhan.
Penerbitan, pencabutan, dan verifikasi memakai smart contract di Sepolia lewat MetaMask. Mode demo (transaksi disimulasikan) tetap tersedia.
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
| Lulusan | Tab **Lulusan**, email dan sandi (`demo1234`) sudah terisi, tekan **Masuk**. Sandi yang salah ditolak, dan setelah 5 kali salah login dikunci 30 detik |
| Kampus (issuer) | Tab **Kampus**, pilih **MetaMask** di bagian Blockchain Sepolia (wallet harus terdaftar sebagai penerbit), atau **Coba sebagai kampus contoh** untuk mode demo tanpa wallet |
| Admin | Tautan **Masuk admin** di bawah layar Masuk |
| HRD (verifier) | Tanpa akun: **Pindai QR sertifikat** atau **Cek dengan ID sertifikat** |

Data tersimpan di browser masing-masing. Untuk mengembalikan data contoh: Admin, Sistem, **Atur ulang data demo**.

## Alur yang bisa dicoba

1. Masuk sebagai Kampus, terbitkan sertifikat dengan PDF apa saja. Di laptop, PDF bisa langsung diseret ke kotak Unggah cepat di Beranda atau ke form penerbitan. Kalau nama file berisi NIM 10 digit (misalnya `2201234567_ijazah.pdf`), kolom NIM terisi otomatis.
2. Di Verifikasi, unggah PDF yang sama: hasilnya **Valid**. Ubah PDF sedikit saja: hasilnya **Tidak ditemukan**.
3. Pindai QR di halaman Sertifikat Terbit dengan kamera HP: langsung membuka halaman hasil verifikasi.
4. Cabut sertifikat di Daftar Sertifikat, lalu verifikasi lagi: hasilnya **Dicabut**.
5. Setelah sertifikat terbit, tekan **Terbitkan lagi untuk angkatan yang sama**: program studi, jenis dokumen, dan tanggal lulus sudah terisi.

## Menyambungkan ke blockchain Sepolia

Kontrak sudah di-deploy di Sepolia: [`0xe3307b8d36a3ac7c3dc9e918f1e2889f6124f7f7`](https://sepolia.etherscan.io/address/0xe3307b8d36a3ac7c3dc9e918f1e2889f6124f7f7#code). Kode sumbernya sudah diverifikasi di Etherscan (Solidity 0.8.34, tanpa optimizer). Alamat ini tertulis di `DEPLOYED_ADDRESS` (`lib/chain.ts`).

Untuk men-deploy ulang kontrak sendiri:

1. Buka [Remix](https://app.remix.live), buat file `CertChain.sol`, salin isi `contracts/CertChain.sol`, lalu compile dengan Solidity 0.8.20 atau lebih baru.
2. Di **Deploy & run transactions**, pilih Environment **Browser Extension**, lalu **Sepolia Testnet - MetaMask**, lalu **Deploy**. Wallet yang men-deploy otomatis menjadi admin kontrak sekaligus penerbit.
3. Salin alamat kontrak ke `DEPLOYED_ADDRESS` di `lib/chain.ts` (atau isi environment variable `NEXT_PUBLIC_CERTCHAIN_ADDRESS` di Vercel), lalu deploy ulang website.
4. Untuk menambah wallet penerbit lain, panggil `addIssuer(alamat)` dari Remix dengan wallet admin.

Setelah tersambung, tab **Kampus** menampilkan pilihan **MetaMask** di bagian Blockchain Sepolia. Penerbitan dan pencabutan dikirim ke kontrak, dan halaman verifikasi membaca status langsung dari kontrak sehingga hasilnya sama di perangkat mana pun. Nama, NIM, berkas, dan alasan pencabutan tetap disimpan di luar blockchain. Mode demo tetap tersedia lewat tombol **Coba sebagai kampus contoh**.

## Deploy ke Vercel

1. Push repo ini ke GitHub.
2. Di vercel.com, pilih **Add New Project**, impor repo `certchain`.
3. Framework terdeteksi otomatis sebagai Next.js. Tekan **Deploy**.

Kalau repo sudah tersambung di **Settings → Git**, setiap push ke `main` ter-deploy otomatis. Kalau belum, buka tab **Deployments**, lalu buat deployment baru dari branch `main`.

## Struktur

```
app/          halaman (App Router), satu folder per route
components/   komponen bersama (Shell.tsx berisi menu samping dan navigasi atas versi website)
contracts/    smart contract CertChain.sol
lib/          tipe data, data contoh, utilitas, koneksi kontrak (chain.ts)
```

Bagian yang belum selesai ditandai komentar `Fase 2` (kontrak) atau `Fase 3` (backend) di kode.
