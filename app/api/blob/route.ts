// Unggah PDF langsung dari browser ke Vercel Blob. Token unggah hanya diberikan
// setelah server memastikan transaksi penerbitan sertifikat tersebut ada di kontrak.
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { json } from '@/lib/server/http';
import { verifyIssued } from '@/lib/server/onchain';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const p = JSON.parse(clientPayload || '{}') as { id?: string; txHash?: string };
        if (!p.id || pathname !== `ijazah/${p.id}.pdf`) throw new Error('Nama file tidak sesuai dengan ID sertifikat.');
        await verifyIssued(p.txHash || '', p.id);
        return { allowedContentTypes: ['application/pdf'], maximumSizeInBytes: 10 * 1024 * 1024, addRandomSuffix: true, tokenPayload: clientPayload };
      },
      onUploadCompleted: async () => {
        /* metadata disimpan lewat POST /api/certificates setelah unggah selesai */
      }
    });
    return json(result);
  } catch (e) {
    return json({ error: (e as Error).message || 'Gagal menyiapkan unggahan.' }, 400);
  }
}
