import React from 'react';
import { motion } from '../lib/motion';

export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex items-center gap-3 text-[var(--muted)]">
      <motion.span
        className="inline-block w-4 h-4 rounded-full bg-[var(--primary)]"
        animate={{ scale: [1, 1.3, 1] }}
        transition={{ repeat: Infinity, duration: 0.9 }}
      />
      <span>{label}</span>
    </div>
  );
}
