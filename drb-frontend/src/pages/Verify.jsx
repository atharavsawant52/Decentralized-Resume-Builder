import React, { useState } from 'react';
import { getResumesByAddress } from '../services/chain';
import { fetchJsonFromCid } from '../services/ipfs';
import ResumePreview from '../components/ResumePreview';
import { motion } from 'framer-motion';
import Modal from '../components/UI/Modal';
import Button from '../components/UI/Button';

const isHexAddress = (a) => /^0x[0-9a-fA-F]{40}$/.test(String(a || ''));
const isCid = (v) => /^baf/i.test(String(v || ''));

export default function Verify() {
  const [mode, setMode] = useState('wallet'); // 'wallet' | 'cid'
  const [input, setInput] = useState('');
  const [ownerForCid, setOwnerForCid] = useState('');
  const [list, setList] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [badge, setBadge] = useState(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);

  const onSearch = async () => {
    setError('');
    setLoading(true);
    setList([]);
    setSelected(null);
    setBadge(null);
    try {
      if (mode === 'wallet') {
        if (!input || !isHexAddress(input)) throw new Error('Enter a valid wallet address (0x...)');
        const items = await getResumesByAddress(input);
        console.debug('[verify] getResumesByAddress result', items);
        setList(items);
      } else {
        if (!input || !isCid(input)) throw new Error('Enter a valid CID (baf...)');
        const data = await fetchJsonFromCid(input);
        console.debug('[verify] fetched by CID', { cid: input, data });
        setSelected({ data, cid: input });
        if (ownerForCid) {
          if (!isHexAddress(ownerForCid)) throw new Error('Owner address must be a valid 0x address');
          const items = await getResumesByAddress(ownerForCid);
          const found = items.find(it => it.cid === input);
          setBadge(found ? 'Verified on-chain' : 'Not found on-chain for given owner');
        }
      }
    } catch (e) {
      const msg = e?.message || String(e);
      setError(/unconfigured name/i.test(msg) ? 'Wrong data type or network. Please refresh.' : msg);
    } finally {
      setLoading(false);
    }
  };

  const onView = async (cid) => {
    setError('');
    setLoading(true);
    try {
      const data = await fetchJsonFromCid(cid);
      console.debug('[verify] view CID', cid, data);
      setSelected({ data, cid });
      setOpen(true);
    } catch (e) {
      const msg = e?.message || String(e);
      setError(/unconfigured name/i.test(msg) ? 'Wrong data type or network. Please refresh.' : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h2>Verify Resume</h2>
        <div className="tabs">
          <button className={`tab ${mode === 'wallet' ? 'active' : ''}`} onClick={() => setMode('wallet')} aria-label="Search by wallet">By Wallet</button>
          <button className={`tab ${mode === 'cid' ? 'active' : ''}`} onClick={() => setMode('cid')} aria-label="Search by CID">By CID</button>
        </div>

        {mode === 'wallet' ? (
          <div className="grid-2 gap">
            <input className="input" aria-label="Wallet address" placeholder="0xWalletAddress" value={input} onChange={e => setInput(e.target.value)} />
            <Button onClick={onSearch} disabled={loading}>{loading ? 'Searching...' : 'Search'}</Button>
          </div>
        ) : (
          <>
            <div className="grid-2 gap">
              <input className="input" aria-label="CID" placeholder="CID (e.g., bafy...)" value={input} onChange={e => setInput(e.target.value)} />
              <Button onClick={onSearch} disabled={loading}>{loading ? 'Fetching...' : 'Fetch'}</Button>
            </div>
            <div className="grid-2 gap">
              <input className="input" aria-label="Owner address" placeholder="(Optional) Owner address to verify on-chain" value={ownerForCid} onChange={e => setOwnerForCid(e.target.value)} />
            </div>
          </>
        )}

        {error && <div className="error">{error}</div>}

        {mode === 'wallet' && (
          <div className="list">
            {list.length === 0 && !loading && <div className="muted">No records.</div>}
            {list.map((it, idx) => (
              <motion.div className="list-item" key={idx} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                <div>
                  <div><strong>CID:</strong> {it.cid}</div>
                  <div className="muted small">
                    Version: {it.version} • Valid: {String(it.valid)} • Time: {new Date(it.timestamp * 1000).toLocaleString()}
                  </div>
                </div>
                <div>
                  <Button className="small" variant="ghost" onClick={() => onView(it.cid)}>View resume</Button>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {mode === 'cid' && badge && (
          <div className={`badge ${badge.startsWith('Verified') ? 'success' : 'warn'}`}>{badge}</div>
        )}
      </div>

      <Modal open={open && !!selected} onClose={() => setOpen(false)} title={selected ? `Preview • ${selected.cid}` : 'Preview'}>
        {selected && <ResumePreview data={selected.data} />}
      </Modal>
    </div>
  );
}
