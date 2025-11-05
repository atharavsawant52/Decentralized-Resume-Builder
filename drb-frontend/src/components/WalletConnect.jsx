import React, { useEffect, useState } from 'react';
import { BrowserProvider } from 'ethers';
import { connectWallet, shortenAddress, getChainId, detectNetwork } from '../services/chain';

export default function WalletConnect({ onConnected }) {
  const [address, setAddress] = useState('');
  const [chainId, setChainId] = useState('');
  const [error, setError] = useState('');

  const handleConnect = async () => {
    setError('');
    try {
      const { provider, signer, address } = await connectWallet();
      setAddress(address);
      const cid = await getChainId(provider);
      setChainId(cid);
      try {
        const net = await detectNetwork();
        setChainId(net.chainId);
      } catch {}
      onConnected && onConnected({ provider, signer, address, chainId: cid });
    } catch (e) {
      setError(e.message || String(e));
    }
  };

  useEffect(() => {
    if (!window.ethereum) return;
    const handler = (accounts) => {
      setAddress(accounts && accounts[0] ? accounts[0] : '');
    };
    const chainHandler = async () => {
      try {
        const provider = new BrowserProvider(window.ethereum);
        const cid = await getChainId(provider);
        setChainId(cid);
      } catch {}
    };
    window.ethereum.on?.('accountsChanged', handler);
    window.ethereum.on?.('chainChanged', chainHandler);
    chainHandler();
    return () => {
      window.ethereum.removeListener?.('accountsChanged', handler);
      window.ethereum.removeListener?.('chainChanged', chainHandler);
    };
  }, []);

  return (
    <div className="wallet-connect">
      {!address ? (
        <button onClick={handleConnect} className="btn">
          Connect Wallet
        </button>
      ) : (
        <div className="connected">
          <span className="badge">Connected: {shortenAddress(address)}</span>
          <span className="muted">Chain: {chainId === 80001 ? 'Mumbai ✅' : chainId || '...'}</span>
        </div>
      )}
      {!window.ethereum && (
        <div className="error">MetaMask not found. Install from metamask.io</div>
      )}
      {error && <div className="error">{error}</div>}
    </div>
  );
}
