import React, { useEffect, useState } from 'react';
import { connectWallet, getResumesByAddress, revokeResume, updateResume } from '../services/chain';
import { fetchJsonFromCid } from '../services/ipfs';
import ResumePreview from '../components/ResumePreview';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Modal from '../components/UI/Modal';
import Button from '../components/UI/Button';

 

export default function MyResumes() {
  const [wallet, setWallet] = useState('');
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [tx, setTx] = useState(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const load = async (addr, prov) => {
    const list = await getResumesByAddress(addr, prov);
    setItems(list);
  };

  const formatError = (e) => {
    const msg = (e && (e.message || e.reason || e.shortMessage)) ? String(e.message || e.reason || e.shortMessage) : String(e || 'Unknown error');
    if (/require\(false\)/i.test(msg) || /CALL_EXCEPTION/i.test(msg)) {
      return 'Action failed on-chain. Check the index, ownership, resume validity, and that you are on the correct network.';
    }
    if (/unconfigured name/i.test(msg)) {
      return 'Wrong data type or network. Please refresh and ensure contract/network is correct.';
    }
    if (/No contract deployed/i.test(msg)) {
      return 'Contract not deployed on this network. Switch network or update the contract address in settings (.env).';
    }
    if (/user rejected/i.test(msg)) {
      return 'Transaction was rejected in the wallet.';
    }
    return msg;
  };

  useEffect(() => {
    (async () => {
      try {
        const { provider, signer, address } = await connectWallet();
        setWallet(address);
        setProvider(provider);
        setSigner(signer);
        await load(address, provider);
      } catch (e) {
        setError(formatError(e));
      }
    })();
  }, []);

  const onView = async (cid) => {
    setLoading(true); setError('');
    try {
      const data = await fetchJsonFromCid(cid);
      setSelected({ cid, data });
      setOpen(true);
    } catch (e) {
      setError(formatError(e));
    } finally {
      setLoading(false);
    }
  };

  const onRevoke = async (index) => {
    if (!window.confirm('Revoke this resume version?')) return;
    setLoading(true); setError(''); setTx(null);
    try {
      const res = await revokeResume(signer, index);
      setTx(res);
      await load(wallet, provider);
    } catch (e) {
      console.error('Revoke error:', e);
      setError(formatError(e));
    } finally {
      setLoading(false);
    }
  };

  const onUpdate = async (index, cid) => {
    setLoading(true); setError('');
    try {
      const data = await fetchJsonFromCid(cid);
      navigate('/', { state: { prefill: data, updateIndex: index } });
    } catch (e) {
      setError(formatError(e));
    } finally {
      setLoading(false);
    }
  };

  const onAttachNewCidToIndex = async (index, newCid) => {
    setLoading(true); setError(''); setTx(null);
    try {
      const res = await updateResume(signer, index, newCid);
      setTx(res);
      await load(wallet, provider);
    } catch (e) {
      setError(formatError(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h2>My Resumes</h2>
        <div className="muted">Address: {wallet || 'Not connected'}</div>
        {error && <div className="error">{error}</div>}
        {tx && (
          <div className="success">
            <div>Tx: <a href={tx.explorerUrl} target="_blank" rel="noreferrer">{tx.txHash}</a></div>
          </div>
        )}
        <div className="list">
          {items.length === 0 && <div className="muted">No resumes found.</div>}
          {items.map((it, idx) => (
            <motion.div
              className="list-item"
              key={idx}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div>
                <div><strong>Index:</strong> {idx} • <strong>Version:</strong> {it.version} • <strong>Valid:</strong> {String(it.valid)}</div>
                <div><strong>CID:</strong> {it.cid}</div>
                <div className="muted small">Time: {new Date(it.timestamp * 1000).toLocaleString()}</div>
              </div>
              <div className="actions-row">
                <Button className="small" variant="ghost" onClick={() => onView(it.cid)}>View</Button>
                <Button className="small" variant="ghost" onClick={() => onUpdate(idx, it.cid)}>Update (prefill)</Button>
                <Button className="small" variant="danger" onClick={() => onRevoke(idx)}>Revoke</Button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <Modal open={open && !!selected} onClose={() => setOpen(false)} title={selected ? `Preview • ${selected.cid}` : 'Preview'}>
        {selected && <ResumePreview data={selected.data} />}
      </Modal>

      <div className="card">
        <h3>Attach New CID to Existing Index</h3>
        <AttachCidForm onSubmit={onAttachNewCidToIndex} />
      </div>
    </div>
  );
}

function AttachCidForm({ onSubmit }) {
  const [index, setIndex] = useState('');
  const [cid, setCid] = useState('');
  return (
    <div className="grid-3 gap">
      <input className="input" placeholder="Index (uint)" value={index} onChange={e => setIndex(e.target.value)} />
      <input className="input" placeholder="New CID" value={cid} onChange={e => setCid(e.target.value)} />
      <button className="btn" onClick={() => {
        if (!index || !cid) return;
        onSubmit(Number(index), cid);
      }}>Update</button>
    </div>
  );
}
