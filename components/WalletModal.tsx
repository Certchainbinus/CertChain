'use client';

import { useEffect, useRef, useState } from 'react';
import { DL, Row } from './ui';
import { short, sleep } from '@/lib/utils';

export interface WalletRequest {
  rows: Row[];
  run: () => void | Promise<void>;
  onReject?: () => void;
  /** true: run() mengirim transaksi asli lewat MetaMask ke Sepolia. */
  real?: boolean;
}

// Mode demo: transaksi disimulasikan. Mode Sepolia: run() membuka MetaMask dan menunggu transaksi masuk blok.
export default function WalletModal({ req, wallet, close }: { req: WalletRequest; wallet?: string; close: () => void }) {
  const [phase, setPhase] = useState<'awaiting' | 'pending' | 'failed'>('awaiting');
  const [err, setErr] = useState('');
  const box = useRef<HTMLElement>(null);

  const reject = () => {
    close();
    req.onReject?.();
  };

  useEffect(() => {
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && phase !== 'pending') reject();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const approve = async () => {
    setPhase('pending');
    if (!req.real) await sleep(1500);
    try {
      await req.run();
      close();
    } catch (e) {
      setErr((e as Error).message || 'Transaksi gagal.');
      setPhase('failed');
    }
  };

  return (
    <div
      className="scrim"
      onClick={(e) => {
        if (e.target === e.currentTarget && phase !== 'pending') reject();
      }}
    >
      <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="wm-t" tabIndex={-1} ref={box}>
        <h2 id="wm-t" className="h2t">
          Tanda tangani transaksi
        </h2>
        <p className="sub">
          MetaMask, <span className="mono">{short(wallet)}</span>
          {req.real ? ' · Sepolia' : ' · mode demo'}
        </p>
        <DL rows={req.rows} />
        {phase === 'awaiting' && (
          <div className="actions even">
            <button type="button" className="btn sec" onClick={reject}>
              Tolak
            </button>
            <button type="button" className="btn" onClick={approve}>
              {req.real ? 'Lanjut ke MetaMask' : 'Setujui'}
            </button>
          </div>
        )}
        {phase === 'pending' && (
          <div className="pending" aria-live="polite">
            <span className="spinner" />
            {req.real ? 'Konfirmasi di jendela MetaMask, lalu tunggu transaksi masuk blok (biasanya 15–30 detik)…' : 'Menunggu konfirmasi jaringan…'}
          </div>
        )}
        {phase === 'failed' && (
          <div>
            <p className="err-msg" role="alert">
              {err}
            </p>
            <div className="actions even">
              <button type="button" className="btn sec" onClick={close}>
                Kembali
              </button>
              <button type="button" className="btn" onClick={approve}>
                Coba lagi
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
