// src/services/ipfs.js
import { NFTStorage } from 'nft.storage';
import { Web3Storage } from 'web3.storage';

const RAW_NFT_TOKEN = import.meta.env.VITE_NFT_STORAGE_TOKEN;
const RAW_WEB3_TOKEN = import.meta.env.VITE_WEB3STORAGE_TOKEN;
const RAW_LIGHTHOUSE_KEY = import.meta.env.VITE_LIGHTHOUSE_API_KEY;

function cleanToken(token) {
  if (!token) return '';
  let t = String(token).trim();
  if (t.toLowerCase().startsWith('bearer ')) t = t.slice(7).trim();
  return t;
}

function getClient() {
  const lighthouseKey = cleanToken(RAW_LIGHTHOUSE_KEY);
  const nftToken = cleanToken(RAW_NFT_TOKEN);
  const web3Token = cleanToken(RAW_WEB3_TOKEN);
  if (lighthouseKey) return { kind: 'lighthouse', client: { key: lighthouseKey } };
  if (nftToken) return { kind: 'nft', client: new NFTStorage({ token: nftToken }) };
  if (web3Token) return { kind: 'web3', client: new Web3Storage({ token: web3Token }) };
  throw new Error('Missing IPFS API token. Set VITE_LIGHTHOUSE_API_KEY or VITE_NFT_STORAGE_TOKEN or VITE_WEB3STORAGE_TOKEN in .env');
}

export function getIpfsUrl(cid, path = '') {
  const suffix = path ? `/${path.replace(/^\/+/, '')}` : '';
  if (cleanToken(RAW_LIGHTHOUSE_KEY)) {
    return `https://gateway.lighthouse.storage/ipfs/${cid}${suffix}`;
  }
  return `https://${cid}.ipfs.dweb.link${suffix}`;
}

export async function fetchJsonFromCid(cid, { timeoutMs = 12000 } = {}) {
  if (!cid || !/^baf/i.test(String(cid))) {
    throw new Error('Invalid CID format');
  }
  const url = getIpfsUrl(cid);
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, mode: 'cors', cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`IPFS fetch failed: ${res.status}`);
    }
    const data = await res.json();
    console.debug('[ipfs] fetched JSON for', cid, data);
    return data;
  } catch (e) {
    const msg = e.name === 'AbortError' ? 'Request timed out' : (e.message || String(e));
    throw new Error(`Failed to fetch CID: ${msg}`);
  } finally {
    clearTimeout(to);
  }
}

export async function uploadJSON(jsonObject) {
  const { kind, client } = getClient();
  try {
    const jsonText = JSON.stringify(jsonObject, null, 2);
    const blob = new Blob([jsonText], { type: 'application/json' });
    if (kind === 'lighthouse') {
      let lighthouse;
      try {
        lighthouse = (await import(/* @vite-ignore */ '@lighthouse-web3/sdk')).default;
      } catch (e) {
        throw new Error('Lighthouse SDK not installed. Run: npm i @lighthouse-web3/sdk');
      }
      // Avoid "files is not iterable": use uploadText for JSON
      const res = await lighthouse.uploadText(jsonText, client.key);
      const cid = res?.data?.Hash || res?.Hash || res?.cid;
      if (!cid) throw new Error('Lighthouse did not return a CID');
      console.log('✅ Uploaded to IPFS via lighthouse.storage, CID:', cid);
      return cid;
    }
    if (kind === 'nft') {
      const cid = await client.storeBlob(blob);
      console.log('✅ Uploaded to IPFS via nft.storage, CID:', cid);
      return cid;
    }
    // web3.storage: use File[]
    const file = new File([blob], 'resume.json', { type: 'application/json' });
    const cid = await client.put([file], { wrapWithDirectory: false });
    console.log('✅ Uploaded to IPFS via web3.storage, CID:', cid);
    return cid;
  } catch (error) {
    console.error('❌ IPFS upload failed:', error);
    const emsg = String(error?.message || error || '');
    if (emsg.toLowerCase().includes('api key')) {
      throw new Error('API Key is missing or malformed. Ensure .env has VITE_LIGHTHOUSE_API_KEY or VITE_NFT_STORAGE_TOKEN or VITE_WEB3STORAGE_TOKEN (without "Bearer "). Restart the dev server.');
    }
    throw new Error('Failed to upload JSON to IPFS');
  }
}
