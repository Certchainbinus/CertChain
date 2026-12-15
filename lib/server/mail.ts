// Email lewat Resend. Tanpa domain sendiri, Resend hanya mengirim ke email pemilik akun Resend.
export const mailReady = () => !!process.env.RESEND_API_KEY;

export async function sendMail(to: string, subject: string, html: string): Promise<boolean> {
  if (!mailReady()) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM || 'CertChain <onboarding@resend.dev>', to: [to], subject, html })
    });
    if (!r.ok) console.error('Resend', r.status, await r.text());
    return r.ok;
  } catch (e) {
    console.error('Resend', e);
    return false;
  }
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

export function issuedMail(p: { name: string; type: string; id: string; institution: string; link: string; origin: string; password?: string; email: string }) {
  const account = p.password
    ? `<p>Akun lulusan Anda sudah dibuat. Masuk di <a href="${p.origin}">${p.origin}</a> dengan:</p>
       <p>Email: <b>${esc(p.email)}</b><br>Kata sandi sementara: <b>${esc(p.password)}</b></p>`
    : `<p>Sertifikat ini sudah muncul di akun CertChain Anda (${esc(p.email)}).</p>`;
  return `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1d1b1a">
    <p>Halo ${esc(p.name)},</p>
    <p>${esc(p.type)} Anda dari ${esc(p.institution)} sudah dicatat di blockchain dengan ID <b>${esc(p.id)}</b>.</p>
    <p>Tautan verifikasi untuk perusahaan: <a href="${p.link}">${p.link}</a></p>
    ${account}
    <p style="color:#6b6560;font-size:13px">Email ini dikirim otomatis oleh CertChain.</p>
  </div>`;
}
