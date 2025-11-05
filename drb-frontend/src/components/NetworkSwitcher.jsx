import React, { useState } from 'react';
import Button from './UI/Button';
import { ensureMumbaiNetwork } from '../services/chain';
import { motion } from '../lib/motion';

export default function NetworkSwitcher() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const onSwitch = async () => {
    setBusy(true); setMsg('');
    try {
      await ensureMumbaiNetwork();
      setMsg('Switched to Polygon Mumbai. You may need to reconnect.');
    } catch (e) {
      setMsg(e.message || 'Failed to switch.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="card" role="status" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="font-semibold">Wrong Network</div>
          <div className="muted small">Please switch to Polygon Mumbai (Chain ID 80001).</div>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={onSwitch} disabled={busy}>{busy ? 'Switching…' : 'Switch to Mumbai Automatically'}</Button>
          <details className="ml-2">
            <summary className="btn small">How to switch manually</summary>
            <div className="muted small" style={{ marginTop: 8 }}>
              MetaMask → Network dropdown → Add/Select "Polygon Mumbai" (Chain ID 80001). RPC: https://rpc.ankr.com/polygon_mumbai
            </div>
          </details>
        </div>
      </div>
      {msg && <div className="success" style={{ marginTop: 8 }}>{msg}</div>}
    </motion.div>
  );
}
