'use client';

import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { Field } from '@/components/ui';
import { pushTx } from '@/lib/store';
import type { Settings } from '@/lib/types';
import { NETWORKS, WALLET_RE, short } from '@/lib/utils';
import { CONTRACT_ADDRESS, addressUrl, friendly, isPaused, setPausedOnchain } from '@/lib/chain';

export default function SettingsPage() {
  const a = useApp();
  const st = a.db.settings;
  const [f, setF] = useState({ network: st.network, contract: st.contract, gasLimit: String(st.gasLimit), paused: st.paused });
  const [er, setEr] = useState<{ contract?: string; gas?: string }>({});
  // Admin dengan wallet asli: jeda penerbitan memanggil setPaused di kontrak Sepolia.
  const chain = !!a.db.session?.chain;
  const [onchainPaused, setOnchainPaused] = useState<boolean | null>(null);
  useEffect(() => {
    if (!chain) return;
    isPaused()
      .then((p) => {
        setOnchainPaused(p);
        setF((x) => ({ ...x, paused: p }));
      })
      .catch(() => a.toast('Status jeda di kontrak tidak bisa dibaca. Coba muat ulang halaman.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chain]);

  const saveChain = () => {
    if (onchainPaused === null) return a.toast('Status kontrak belum terbaca.');
    if (f.paused === onchainPaused) return a.toast('Tidak ada perubahan.');
    a.openWallet({
      real: true,
      rows: [['Aksi', f.paused ? 'Jeda penerbitan' : 'Lanjutkan penerbitan'], ['Fungsi kontrak', `setPaused(${f.paused})`, true], ['Kontrak', short(CONTRACT_ADDRESS), true], ['Jaringan', 'Sepolia']],
      run: async () => {
        let real: { hash: string; block: number };
        try {
          real = await setPausedOnchain(a.db.session?.wallet as string, f.paused);
        } catch (e) {
          throw new Error(friendly(e));
        }
        a.update((d) => {
          d.settings.paused = f.paused;
          pushTx(d, { type: 'jeda', label: f.paused ? 'Penerbitan dijeda' : 'Penerbitan dilanjutkan', ref: 'Kontrak', inst: 'Admin' }, real);
          return d;
        });
        setOnchainPaused(f.paused);
        a.toast(f.paused ? 'Penerbitan dijeda di kontrak.' : 'Penerbitan dilanjutkan.');
      },
      onReject: () => a.toast('Transaksi dibatalkan. Tidak ada perubahan.')
    });
  };

  const saveIt = () => {
    const x: { contract?: string; gas?: string } = {};
    if (!WALLET_RE.test(f.contract.trim())) x.contract = 'Alamat kontrak harus 0x diikuti 40 karakter heksadesimal.';
    if (!/^\d+$/.test(f.gasLimit) || +f.gasLimit < 21000) x.gas = 'Batas gas minimal 21000.';
    setEr(x);
    if (Object.keys(x).length) return;
    a.openWallet({
      rows: [['Aksi', 'Perbarui pengaturan'], ['Jaringan', NETWORKS[f.network]], ['Kontrak', short(f.contract.trim()), true], ['Penerbitan', f.paused ? 'Dijeda' : 'Berjalan']],
      run: () => {
        a.update((d) => {
          d.settings = { network: f.network as Settings['network'], contract: f.contract.trim(), gasLimit: +f.gasLimit, paused: f.paused };
          pushTx(d, { type: 'jeda', label: 'Perubahan pengaturan', ref: f.paused ? 'Penerbitan dijeda' : 'Pengaturan sistem', inst: 'Admin' });
          return d;
        });
        a.toast('Pengaturan disimpan.');
      },
      onReject: () => a.toast('Transaksi dibatalkan. Tidak ada perubahan.')
    });
  };

  return (
    <div className="screen narrow">
      <h1 className="h1">Pengaturan sistem</h1>
      {chain ? (
        <>
          <ul className="list top mt20">
            <li className="row" style={{ minHeight: 50 }}><span className="main t1">Jaringan</span><span className="t2">Sepolia Testnet</span></li>
            <li className="row" style={{ minHeight: 50 }}>
              <span className="main t1">Kontrak</span>
              <a className="link mono" href={addressUrl(CONTRACT_ADDRESS)} target="_blank" rel="noreferrer">{short(CONTRACT_ADDRESS)}</a>
            </li>
            <li className="row" style={{ minHeight: 50 }}>
              <span className="main t1">Status penerbitan</span>
              <span className="t2">{onchainPaused === null ? 'Membaca…' : onchainPaused ? 'Dijeda' : 'Berjalan'}</span>
            </li>
          </ul>
          <ul className="list top mt20">
            <li>
              <label className="row" style={{ minHeight: 52 }}>
                <span className="main t1">Jeda semua penerbitan</span>
                <input type="checkbox" checked={f.paused} disabled={onchainPaused === null} onChange={(e) => setF({ ...f, paused: e.target.checked })} style={{ width: 20, height: 20, accentColor: 'var(--accent)' }} />
              </label>
            </li>
          </ul>
          <button type="button" className="btn mt24" onClick={saveChain}>Simpan ke kontrak</button>
        </>
      ) : (
      <>
      <fieldset style={{ border: 0, margin: '20px 0 0', padding: 0 }}>
        <legend className="label">Jaringan</legend>
        <ul className="list top">
          {Object.keys(NETWORKS).map((k) => (
            <li key={k}>
              <label className="row" style={{ minHeight: 50 }}>
                <span className="main t1">{NETWORKS[k]}</span>
                <input
                  type="radio"
                  name="net"
                  checked={f.network === k}
                  onChange={() => setF({ ...f, network: k as Settings['network'] })}
                  style={{ width: 20, height: 20, accentColor: 'var(--accent)' }}
                />
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <Field id="s-c" label="Alamat smart contract" err={er.contract}>
        <input id="s-c" className="input mono" style={{ fontSize: 13 }} value={f.contract} aria-invalid={!!er.contract} onChange={(e) => setF({ ...f, contract: e.target.value })} />
      </Field>
      <Field id="s-g" label="Batas gas per transaksi" err={er.gas}>
        <input id="s-g" className="input mono" inputMode="numeric" value={f.gasLimit} aria-invalid={!!er.gas} onChange={(e) => setF({ ...f, gasLimit: e.target.value })} />
      </Field>
      <ul className="list top mt20">
        <li>
          <label className="row" style={{ minHeight: 52 }}>
            <span className="main t1">Jeda semua penerbitan</span>
            <input
              type="checkbox"
              checked={f.paused}
              onChange={(e) => setF({ ...f, paused: e.target.checked })}
              style={{ width: 20, height: 20, accentColor: 'var(--accent)' }}
            />
          </label>
        </li>
      </ul>
      <button type="button" className="btn mt24" onClick={saveIt}>Simpan</button>
      </>
      )}
      <ul className="list top mt24">
        <li>
          <button type="button" className="row" onClick={a.resetDemo}>
            <span className="main">
              <span className="t1">Atur ulang data demo</span>
              <span className="t2">Kembalikan semua data contoh di perangkat ini</span>
            </span>
          </button>
        </li>
        <li>
          <button type="button" className="row" onClick={a.logout}>
            <span className="main t1" style={{ color: 'var(--accent)', fontWeight: 600 }}>Keluar</span>
          </button>
        </li>
      </ul>
    </div>
  );
}
