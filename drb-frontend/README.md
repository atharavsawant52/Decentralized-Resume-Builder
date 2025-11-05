# Decentralized Resume Builder (Frontend)

A React + ethers.js + Web3.Storage/NFT.Storage frontend to create, store (IPFS), and register resume CIDs on a smart contract.
Now featuring a modern Web3 UI, smooth animations, and high‑quality PDF export.

## Environment

Create a `.env` file in project root (same level as package.json) based on `.env.example`:

```
VITE_WEB3STORAGE_TOKEN=YOUR_WEB3_STORAGE_API_TOKEN
VITE_CONTRACT_ADDRESS=0xPASTE_CONTRACT_ADDRESS
```

- `VITE_WEB3STORAGE_TOKEN`: Get from https://web3.storage
- `VITE_CONTRACT_ADDRESS`: Address of deployed `ResumeRegistry` on Mumbai.

Place the contract ABI at `src/contracts/ResumeRegistryABI.json` (a minimal skeleton is already provided; replace with your real ABI if it differs).

## Install dependencies

Make sure Node.js LTS is installed. In the `drb-frontend` root:

```
npm install
```

If you are missing deps, install explicitly:

```
npm install framer-motion html2canvas jspdf html2pdf.js classnames
```

If using Vite:
```
npm run dev
```

If using Create React App:
```
npm start
```

## TailwindCSS

Tailwind v4 is enabled via the Vite plugin and `@import "tailwindcss"` in `src/index.css`. Custom theme variables and print styles are included.

## Running locally

1. Set `.env` values.
2. Install dependencies: `npm install`
3. Start dev server: `npm run dev`
4. Open MetaMask and switch to the configured testnet (see `.env`: `VITE_CHAIN_ID`).

## Deploying the Contract (Remix quick start)

- Use the provided `ResumeRegistry.sol` (not included here).
- Compile and deploy to Mumbai in Remix.
- Copy the deployed address into `.env` as `VITE_CONTRACT_ADDRESS`.
- Export the ABI JSON from Remix and paste into `src/contracts/ResumeRegistryABI.json` if needed.

## Demo checklist

- Connect MetaMask (Mumbai/Amoy as configured)
- Editor: Load `public/sample-resume.json` manually or fill the form
- Click Save → observe HUD: "Uploading to IPFS..." then "Waiting for transaction..."
- See CID (NFT.storage gateway link) and tx link button
- Verify page:
  - By Wallet: paste wallet, view entries, open modal preview, Download PDF
  - By CID: paste CID; optionally owner address to see verification badge
- My Resumes: animated list, modal view, update/revoke actions
- PDF Export: Click "Download PDF" in preview; if rendering differs, try browser Print to PDF
- Mobile: sidebar collapses, editor stacks, preview responsive

## Notes / Warnings

- IPFS data is public. Do not upload private info.
- Uses your configured testnet (Mumbai/Amoy). Do not use mainnet with this app.
- Errors are shown inline; common MetaMask errors are handled via try/catch.
- Timestamps are displayed as `new Date(timestamp * 1000).toLocaleString()`.

## Sample data

`public/sample-resume.json` included. Use it to test the editor and PDF export.
