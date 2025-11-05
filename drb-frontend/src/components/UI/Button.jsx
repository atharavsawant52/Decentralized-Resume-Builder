import React from 'react';
import { motion } from '../../lib/motion';
import cls from 'classnames';

export default function Button({ className, children, onClick, disabled, variant = 'primary', type = 'button', ariaLabel }) {
  const base = 'inline-flex items-center justify-center rounded-xl px-4 py-2 border transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-violet-500 disabled:opacity-60 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-[var(--primary)] border-[var(--primary)] text-white hover:brightness-110',
    ghost: 'bg-transparent border-[var(--border)] text-[var(--text)] hover:bg-[rgba(124,58,237,0.12)]',
    danger: 'bg-red-500 border-red-500 text-white hover:brightness-110'
  };
  return (
    <motion.button
      type={type}
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.98 }}
      className={cls(base, variants[variant], className)}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
    >
      {children}
    </motion.button>
  );
}
