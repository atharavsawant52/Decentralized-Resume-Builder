import { BrowserProvider, Contract, JsonRpcProvider } from 'ethers';
import abi from '../contracts/ResumeRegistryABI.json';

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;
const TX_EXPLORER = import.meta.env.VITE_TX_EXPLORER || '';
const EXPECTED_CHAIN_ID = Number(import.meta.env.VITE_CHAIN_ID || '80001'); // no longer enforced
const MUMBAI_HEX = '0x13881'; // kept for optional helpers
const FALLBACK_RPC = import.meta.env.VITE_FALLBACK_RPC_URL || '';
const SKIP_DEPLOY_CHECK = String(import.meta.env.VITE_SKIP_DEPLOY_CHECK || '').toLowerCase() === 'true';

function ensureContractAddress() {
  if (!CONTRACT_ADDRESS || CONTRACT_ADDRESS === '0xPASTE_CONTRACT_ADDRESS') {
    throw new Error('Set a valid VITE_CONTRACT_ADDRESS in .env');
  }
}

// Basic validators
function isHexAddress(a) { return /^0x[0-9a-fA-F]{40}$/.test(String(a || '')); }
function isCid(v) { return /^baf/i.test(String(v || '')); }
function validateAddress(a) {
  if (!isHexAddress(a) || isCid(a)) {
    throw new Error('Invalid address configured. Please set a valid 0x contract address in .env');
  }
}

async function buildTxExplorerUrl(providerLike, txHash) {
  if (TX_EXPLORER) return `${TX_EXPLORER}/${txHash}`;
  try {
    const net = await providerLike.getNetwork();
    const id = Number(net.chainId);
    let base = '';
    switch (id) {
      case 1:
        base = 'https://etherscan.io/tx';
        break;
      case 11155111: // Sepolia
        base = 'https://sepolia.etherscan.io/tx';
        break;
      case 137: // Polygon
        base = 'https://polygonscan.com/tx';
        break;
      case 80001: // Mumbai
        base = 'https://mumbai.polygonscan.com/tx';
        break;
      default:
        base = 'https://explorer.blockscout.com/tx';
    }
    return `${base}/${txHash}`;
  } catch {
    return txHash; // fallback
  }
}

function getReadProvider(providerLike) {
  if (FALLBACK_RPC) return new JsonRpcProvider(FALLBACK_RPC);
  return providerLike;
}

async function ensureDeployed(providerLike) {
  if (SKIP_DEPLOY_CHECK) {
    console.warn('[chain] Skipping deployment check due to VITE_SKIP_DEPLOY_CHECK=true');
    return;
  }
  validateAddress(CONTRACT_ADDRESS);
  const reader = getReadProvider(providerLike);
  const attempts = 3;
  for (let i = 0; i < attempts; i++) {
    try {
      const code = await reader.getCode(CONTRACT_ADDRESS);
      if (!code || code === '0x') {
        throw new Error(`No contract deployed at ${CONTRACT_ADDRESS} on the connected network.`);
      }
      return;
    } catch (e) {
      const msg = String(e?.message || '');
      // -32002 or throttling: don't block UX; warn and proceed
      if (msg.includes('-32002') || /too many errors|rate/i.test(msg)) {
        console.warn('[chain] Skipping deployment check due to throttled RPC. Proceeding.');
        return;
      }
      if (i === attempts - 1) throw e;
      await new Promise(r => setTimeout(r, 300 * (i + 1)));
    }
  }
}

export async function connectWallet() {
  if (!window.ethereum) {
    throw new Error('MetaMask (window.ethereum) not found. Please install MetaMask.');
  }
  const provider = new BrowserProvider(window.ethereum);
  await provider.send('eth_requestAccounts', []);
  const net = await provider.getNetwork();
  console.log('[chain] Connected chainId:', Number(net.chainId));
  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  return { provider, signer, address };
}

export function getContract(signerOrProvider) {
  ensureContractAddress();
  validateAddress(CONTRACT_ADDRESS);
  return new Contract(CONTRACT_ADDRESS, abi, signerOrProvider);
}

export async function registerResumeOnChain(signer, cid) {
  ensureContractAddress();
  // No strict network enforcement; log current chain
  try {
    const net = await (signer.provider || signer).getNetwork();
    console.log('[chain] register on chainId:', Number(net.chainId));
  } catch {}
  await ensureDeployed(signer.provider || signer);
  const contract = getContract(signer);
  if (!cid || typeof cid !== 'string' || !/^baf/i.test(cid)) {
    throw new Error('Invalid CID format. Upload to IPFS first and try again.');
  }
  const owner = await signer.getAddress();
  if (!isHexAddress(owner)) throw new Error('Wallet address is invalid. Reconnect and try again.');
  const tx = await contract.registerResume(cid);
  const receipt = await tx.wait();
  const txHash = receipt.hash || tx.hash;
  const explorerUrl = await buildTxExplorerUrl(signer.provider || signer, txHash);
  return { txHash, explorerUrl };
}

export async function updateResume(signer, index, cid) {
  ensureContractAddress();
  try {
    const net = await (signer.provider || signer).getNetwork();
    console.log('[chain] update on chainId:', Number(net.chainId));
  } catch {}
  await ensureDeployed(signer.provider || signer);
  const contract = getContract(signer);
  // Pre-validate owner, index, and cid
  const owner = await signer.getAddress();
  if (!isHexAddress(owner)) throw new Error('Wallet address is invalid. Reconnect and try again.');
  if (!Number.isInteger(Number(index)) || index < 0) throw new Error('Invalid index.');
  if (!cid || typeof cid !== 'string' || !/^baf/i.test(cid)) throw new Error('Invalid CID format.');
  try {
    const items = await contract.resumes(owner);
    if (Number(index) >= items.length) throw new Error(`Invalid index ${index}. You have ${items.length} items.`);
  } catch {}
  const tx = await contract.updateResume(index, cid);
  const receipt = await tx.wait();
  const txHash = receipt.hash || tx.hash;
  const explorerUrl = await buildTxExplorerUrl(signer.provider || signer, txHash);
  return { txHash, explorerUrl };
}

export async function revokeResume(signer, index) {
  ensureContractAddress();
  try {
    const net = await (signer.provider || signer).getNetwork();
    console.log('[chain] revoke on chainId:', Number(net.chainId));
  } catch {}
  await ensureDeployed(signer.provider || signer);
  const contract = getContract(signer);
  // Pre-validate index and ownership to avoid opaque require(false) reverts
  try {
    const owner = await signer.getAddress();
    const items = await contract.resumes(owner);
    const list = items.map((r) => ({ cid: r.cid, valid: Boolean(r.valid) }));
    if (!Number.isInteger(Number(index)) || index < 0 || index >= list.length) {
      throw new Error(`Invalid resume index ${index}. You have ${list.length} resum${list.length === 1 ? 'e' : 'es'}.`);
    }
    if (!list[index].valid) {
      throw new Error('This resume is already revoked.');
    }
  } catch (preErr) {
    // If the read failed for some reason, continue to attempt the tx but surface the message
    if (preErr && preErr.message) {
      throw preErr;
    }
  }
  try {
    const tx = await contract.revokeResume(index);
    const receipt = await tx.wait();
    const txHash = receipt.hash || tx.hash;
    const explorerUrl = await buildTxExplorerUrl(signer.provider || signer, txHash);
    return { txHash, explorerUrl };
  } catch (err) {
    // Provide clearer guidance when the contract reverts without data
    const reason = err?.reason || err?.shortMessage || err?.message || 'Transaction reverted';
    throw new Error(`Revoke failed: ${reason}. Ensure the index exists, you are the owner, and the resume is currently valid on this network.`);
  }
}

export async function getResumesByAddress(address, provider) {
  ensureContractAddress();
  if (!isHexAddress(address)) {
    console.warn('[chain] getResumesByAddress: invalid address provided');
    return [];
  }
  let effectiveProvider = provider;
  if (!effectiveProvider) {
    if (!window.ethereum) throw new Error('No provider available');
    effectiveProvider = new BrowserProvider(window.ethereum);
  }
  try {
    const net = await effectiveProvider.getNetwork();
    console.log('[chain] read on chainId:', Number(net.chainId));
  } catch {}
  await ensureDeployed(effectiveProvider);
  try {
    const contract = getContract(effectiveProvider);
    const items = await contract.resumes(address);
    return items.map((r) => ({
      cid: r.cid,
      timestamp: Number(r.timestamp),
      version: Number(r.version),
      valid: Boolean(r.valid)
    }));
  } catch (e) {
    const msg = String(e?.message || '');
    console.warn('[chain] resumes() read failed:', msg);
    // Keep UI functional: return empty list and let user operate other parts
    return [];
  }
}

export function shortenAddress(addr) {
  if (!addr) return '';
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export async function getChainId(provider) {
  const net = await provider.getNetwork();
  return Number(net.chainId);
}

export async function detectNetwork() {
  if (!window.ethereum) throw new Error('MetaMask not found');
  const provider = new BrowserProvider(window.ethereum);
  const net = await provider.getNetwork();
  const chainId = Number(net.chainId);
  return { chainId, isMumbai: chainId === 80001 };
}

export async function ensureMumbaiNetwork() {
  if (!window.ethereum) throw new Error('MetaMask not found');
  try {
    await window.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: MUMBAI_HEX }] });
    return true;
  } catch (err) {
    // 4902: chain not added
    if (err && err.code === 4902) {
      try {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: MUMBAI_HEX,
            chainName: 'Polygon Mumbai',
            nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
            rpcUrls: ['https://rpc.ankr.com/polygon_mumbai'],
            blockExplorerUrls: ['https://mumbai.polygonscan.com']
          }]
        });
        return true;
      } catch (e2) {
        throw new Error('Failed to add Polygon Mumbai to MetaMask');
      }
    }
    throw new Error('Failed to switch to Polygon Mumbai');
  }
}

