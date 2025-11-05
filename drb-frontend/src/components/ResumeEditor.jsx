import React, { useEffect, useMemo, useState } from 'react';
import { uploadJSON } from '../services/ipfs';
import { connectWallet, registerResumeOnChain } from '../services/chain';
import ResumePreview from './ResumePreview';
import { useLocation } from 'react-router-dom';
import Button from './UI/Button';
import LoadingSpinner from './LoadingSpinner';

function emptyState() {
  return {
    name: '',
    headline: '',
    education: [],
    experience: [],
    projects: [],
    skills: '',
    contact: { email: '', phone: '' }
  };
}

function toSchema(form, walletAddress) {
  return {
    name: form.name,
    wallet: walletAddress || '',
    headline: form.headline,
    education: form.education.map(e => ({
      school: e.school || '',
      degree: e.degree || '',
      from: e.from || '',
      to: e.to || ''
    })),
    experience: form.experience.map(e => ({
      title: e.title || '',
      company: e.company || '',
      from: e.from || '',
      to: e.to || '',
      description: e.description || ''
    })),
    projects: form.projects.map(p => ({
      name: p.name || '',
      desc: p.desc || '',
      link: p.link || ''
    })),
    skills: (form.skills || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean),
    contact: {
      email: form.contact.email || '',
      phone: form.contact.phone || ''
    }
  };
}

export default function ResumeEditor() {
  const location = useLocation();
  const prefill = location.state?.prefill || null;

  const [form, setForm] = useState(emptyState());
  const [wallet, setWallet] = useState('');
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState('');
  const [cid, setCid] = useState('');
  const [tx, setTx] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (prefill) {
      const skillsString = Array.isArray(prefill.skills)
        ? prefill.skills.join(', ')
        : prefill.skills || '';
      setForm({
        name: prefill.name || '',
        headline: prefill.headline || '',
        education: prefill.education || [],
        experience: prefill.experience || [],
        projects: prefill.projects || [],
        skills: skillsString,
        contact: prefill.contact || { email: '', phone: '' }
      });
    }
  }, [prefill]);

  const previewData = useMemo(() => toSchema(form, wallet), [form, wallet]);

  const updateField = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const updateNestedArray = (key, idx, field, value) => {
    setForm(prev => {
      const arr = [...prev[key]];
      arr[idx] = { ...arr[idx], [field]: value };
      return { ...prev, [key]: arr };
    });
  };

  const addToArray = (key, template) => {
    setForm(prev => ({ ...prev, [key]: [...prev[key], template] }));
  };

  const removeFromArray = (key, idx) => {
    setForm(prev => {
      const arr = [...prev[key]];
      arr.splice(idx, 1);
      return { ...prev, [key]: arr };
    });
  };

  const onSave = async () => {
    setError('');
    setLoading(true);
    setPhase('ipfs');
    setCid('');
    setTx(null);
    try {
      if (!form.name.trim()) throw new Error('Name is required');
      const skills = (form.skills || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      if (skills.length === 0) throw new Error('At least one skill is required');

      const { provider, signer, address } = await connectWallet();
      setWallet(address);

      const schema = toSchema(form, address);
      const cid = await uploadJSON(schema);
      setCid(cid);
      setPhase('tx');
      const result = await registerResumeOnChain(signer, cid);
      setTx(result);
      setPhase('done');
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setLoading(false);
      if (phase !== 'done') setPhase('');
    }
  };

  return (
    <div className="editor-layout" style={{ backgroundColor: '#0e0e0e', color: 'white', minHeight: '100vh' }}>
      <div className="editor-column">
        <div
          className="card"
          aria-label="Resume editor"
          style={{
            backgroundColor: '#1a1a1a',
            color: 'white',
            border: '1px solid #333',
            padding: '1.5rem',
            borderRadius: '12px'
          }}
        >
          <h2 className="mb-2">Create / Edit Resume</h2>

          <label className="label">Name *</label>
          <input
            aria-label="Full name"
            className="input"
            style={{
              backgroundColor: '#222',
              color: 'white',
              border: '1px solid #444'
            }}
            value={form.name}
            onChange={e => updateField('name', e.target.value)}
            placeholder="Your full name"
          />

          <label className="label">Headline</label>
          <input
            aria-label="Headline"
            className="input"
            style={{
              backgroundColor: '#222',
              color: 'white',
              border: '1px solid #444'
            }}
            value={form.headline}
            onChange={e => updateField('headline', e.target.value)}
            placeholder="e.g., Full Stack Developer"
          />

          <div className="section-row">
            <div className="section-col">
              <div className="section-header">
                <h3>Skills *</h3>
              </div>
              <input
                aria-label="Skills"
                className="input"
                style={{
                  backgroundColor: '#222',
                  color: 'white',
                  border: '1px solid #444'
                }}
                value={form.skills}
                onChange={e => updateField('skills', e.target.value)}
                placeholder="Comma separated (e.g., React, Node.js, Solidity)"
              />
            </div>
          </div>

          <div className="section-row">
            <div className="section-col">
              <div className="section-header">
                <h3>Experience</h3>
                <Button variant="ghost" className="small" onClick={() => addToArray('experience', { title: '', company: '', from: '', to: '', description: '' })}>+ Add</Button>
              </div>
              {form.experience.map((e, i) => (
                <div className="grid-2 gap" key={i}>
                  {['title', 'company', 'from', 'to'].map(f => (
                    <input
                      key={f}
                      className="input"
                      style={{
                        backgroundColor: '#222',
                        color: 'white',
                        border: '1px solid #444'
                      }}
                      placeholder={f.charAt(0).toUpperCase() + f.slice(1)}
                      value={e[f]}
                      onChange={ev => updateNestedArray('experience', i, f, ev.target.value)}
                    />
                  ))}
                  <textarea
                    className="input"
                    style={{
                      backgroundColor: '#222',
                      color: 'white',
                      border: '1px solid #444'
                    }}
                    placeholder="Description"
                    value={e.description}
                    onChange={ev => updateNestedArray('experience', i, 'description', ev.target.value)}
                  />
                  <div className="right">
                    <Button variant="danger" className="small" onClick={() => removeFromArray('experience', i)}>Remove</Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="section-row">
            <div className="section-col">
              <div className="section-header">
                <h3>Education</h3>
                <Button variant="ghost" className="small" onClick={() => addToArray('education', { school: '', degree: '', from: '', to: '' })}>+ Add</Button>
              </div>
              {form.education.map((ed, i) => (
                <div className="grid-2 gap" key={i}>
                  {['school', 'degree', 'from', 'to'].map(f => (
                    <input
                      key={f}
                      className="input"
                      style={{
                        backgroundColor: '#222',
                        color: 'white',
                        border: '1px solid #444'
                      }}
                      placeholder={f.charAt(0).toUpperCase() + f.slice(1)}
                      value={ed[f]}
                      onChange={ev => updateNestedArray('education', i, f, ev.target.value)}
                    />
                  ))}
                  <div className="right">
                    <Button variant="danger" className="small" onClick={() => removeFromArray('education', i)}>Remove</Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="section-row">
            <div className="section-col">
              <div className="section-header">
                <h3>Projects</h3>
                <button
                  className="btn small"
                  style={{
                    backgroundColor: '#333',
                    color: 'white',
                    border: '1px solid #555'
                  }}
                  onClick={() => addToArray('projects', { name: '', desc: '', link: '' })}
                >
                  + Add
                </button>
              </div>
              {form.projects.map((p, i) => (
                <div className="grid-2 gap" key={i}>
                  {['name', 'link'].map(f => (
                    <input
                      key={f}
                      className="input"
                      style={{
                        backgroundColor: '#222',
                        color: 'white',
                        border: '1px solid #444'
                      }}
                      placeholder={f === 'link' ? 'Link (https://...)' : 'Name'}
                      value={p[f]}
                      onChange={ev => updateNestedArray('projects', i, f, ev.target.value)}
                    />
                  ))}
                  <textarea
                    className="input"
                    style={{
                      backgroundColor: '#222',
                      color: 'white',
                      border: '1px solid #444'
                    }}
                    placeholder="Short description"
                    value={p.desc}
                    onChange={ev => updateNestedArray('projects', i, 'desc', ev.target.value)}
                  />
                  <div className="right">
                    <button
                      className="btn danger small"
                      style={{
                        backgroundColor: '#550000',
                        color: 'white',
                        border: '1px solid #700000'
                      }}
                      onClick={() => removeFromArray('projects', i)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="section-row">
            <div className="section-col">
              <h3>Contact</h3>
              <div className="grid-2 gap">
                {['email', 'phone'].map(f => (
                  <input
                    key={f}
                    className="input"
                    style={{
                      backgroundColor: '#222',
                      color: 'white',
                      border: '1px solid #444'
                    }}
                    placeholder={f === 'email' ? 'Email (optional)' : 'Phone (optional)'}
                    value={form.contact[f]}
                    onChange={e => setForm(prev => ({ ...prev, contact: { ...prev.contact, [f]: e.target.value } }))}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="actions">
            <Button variant="primary" onClick={onSave} disabled={loading} ariaLabel="Save to IPFS and register on-chain">
              {loading ? (phase === 'tx' ? 'Waiting for transaction...' : 'Uploading to IPFS...') : 'Save to IPFS + Register'}
            </Button>
          </div>

          {cid && (
            <div className="success">
              <div>
                CID:{' '}
                <a href={`https://${cid}.ipfs.nftstorage.link`} target="_blank" rel="noreferrer" style={{ color: '#6cf' }}>
                  {cid}
                </a>
              </div>
            </div>
          )}
          {tx && (
            <div className="success">
              <div>
                Tx:{' '}
                <a href={tx.explorerUrl} target="_blank" rel="noreferrer" style={{ color: '#6cf' }}>
                  {tx.txHash}
                </a>
              </div>
              <div className="muted small" style={{ color: '#aaa' }}>
                It may take a few seconds to index.
              </div>
            </div>
          )}
          {error && <div className="error" style={{ color: '#f55' }}>{error}</div>}
          {loading && (
            <div className="mt-2">
              <LoadingSpinner label={phase === 'tx' ? 'Waiting for transaction confirmation...' : 'Uploading to IPFS...'} />
            </div>
          )}
          <div className="muted small" style={{ color: '#888' }}>
            Requires MetaMask on the configured testnet.
          </div>
        </div>
      </div>

      <div className="preview-column">
        <div
          className="card"
          style={{
            backgroundColor: '#1a1a1a',
            color: 'white',
            border: '1px solid #333',
            padding: '1.5rem',
            borderRadius: '12px'
          }}
        >
          <h2>Live Preview</h2>
          <ResumePreview data={previewData} />
        </div>
      </div>
    </div>
  );
}
