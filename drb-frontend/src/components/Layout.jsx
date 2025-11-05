import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from '../lib/motion';
import WalletConnect from './WalletConnect';

export default function Layout({ children }) {
  const location = useLocation();
  return (
    <div>
      <header className="nav">
        <div className="flex items-center gap-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="g" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                <stop stopColor="#7C3AED"/>
                <stop offset="1" stopColor="#00F5A0"/>
              </linearGradient>
            </defs>
            <rect x="3" y="3" width="18" height="18" rx="6" stroke="url(#g)" strokeWidth="2"/>
            <path d="M8 12h8" stroke="url(#g)" strokeWidth="2" strokeLinecap="round"/>
            <path d="M12 8v8" stroke="url(#g)" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          <span className="font-semibold">DRB</span>
        </div>
        <nav className="flex items-center gap-2">
          <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`} aria-label="Editor">Editor</Link>
          <Link to="/verify" className={`nav-link ${location.pathname === '/verify' ? 'active' : ''}`} aria-label="Verify">Verify</Link>
          <Link to="/my" className={`nav-link ${location.pathname === '/my' ? 'active' : ''}`} aria-label="My Resumes">My Resumes</Link>
        </nav>
        <div className="nav-right">
          <WalletConnect />
        </div>
      </header>
      <motion.main
        className="main"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.25 }}
      >
        {children}
      </motion.main>
    </div>
  );
}
