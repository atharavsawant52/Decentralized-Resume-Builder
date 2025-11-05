import React from 'react';
import { motion } from 'framer-motion';
import cls from 'classnames';

export default function Card({ children, className, as = 'div', ...rest }) {
  const Comp = motion[as] || motion.div;
  return (
    <Comp
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={cls('card', className)}
      {...rest}
    >
      {children}
    </Comp>
  );
}
