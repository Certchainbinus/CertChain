'use client';

import { DL, Header, Icon } from '@/components/ui';

const FAQ: [string, string][] = [
  ['Isi ijazah disimpan di blockchain?', 'Tidak. Yang dicatat hanya ID, hash SHA-256, wallet penerbit, status, dan waktunya.'],
  ['Perlu akun untuk verifikasi?', 'Tidak. Cukup pindai QR, ketik ID, atau unggah PDF.'],
  ['Apa arti status Dicabut?', 'Kampus membatalkan sertifikat, misalnya karena koreksi data.'],
  ['Kenapa PDF saya tidak cocok?', 'File yang diubah sedikit pun menghasilkan hash berbeda. Gunakan file asli dari kampus.']
];

export default function InfoPage() {
  return (
    <div className="screen narrow">
      <Header title="Cara kerja" />
      <ol className="how">
        <li><div><span className="t1">Kampus menerbitkan</span><span className="t2" style={{ fontSize: 14 }}>Hash PDF dicatat ke smart contract.</span></div></li>
        <li><div><span className="t1">Lulusan membagikan</span><span className="t2" style={{ fontSize: 14 }}>Lewat kode QR atau tautan verifikasi.</span></div></li>
        <li><div><span className="t1">HRD memverifikasi</span><span className="t2" style={{ fontSize: 14 }}>Tanpa akun, hasil langsung tampil.</span></div></li>
      </ol>
      <div className="mt24">
        <DL rows={[['Di blockchain', 'ID, hash, wallet penerbit, status, waktu'], ['Di database dan file storage', 'File PDF, profil, alasan pencabutan, log']]} />
      </div>
      <h2 className="h2t mt24" style={{ fontSize: 20 }}>FAQ</h2>
      {FAQ.map(([q, ans], i) => (
        <details key={q} className="faq" open={i === 0}>
          <summary>{q}<Icon n="down" s={16} /></summary>
          <p>{ans}</p>
        </details>
      ))}
    </div>
  );
}
