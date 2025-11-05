// Local shim for Framer Motion to avoid hard dependency during dev/install.
// If framer-motion is installed, you can replace imports to use it directly.
import React from 'react';

export const motion = new Proxy({}, {
  get(_, tag) {
    const Comp = tag in React ? tag : 'div';
    return React.forwardRef(({ children, ...props }, ref) => {
      const {
        whileHover,
        whileTap,
        initial,
        animate,
        exit,
        transition,
        variants,
        layout,
        layoutId,
        drag,
        dragConstraints,
        dragElastic,
        dragMomentum,
        ...rest
      } = props;
      return React.createElement(Comp, { ref, ...rest }, children);
    });
  }
});

export function AnimatePresence({ children }) {
  return React.createElement(React.Fragment, null, children);
}
