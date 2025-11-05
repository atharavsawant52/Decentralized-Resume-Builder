import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from './lib/motion';
import Layout from './components/Layout';
import Home from './pages/Home';
import Verify from './pages/Verify';
import MyResumes from './pages/MyResumes';

function AnimatedRoutes() {
  const location = useLocation();
  const variants = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 }
  };
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<motion.div variants={variants} initial="initial" animate="animate" exit="exit"><Home /></motion.div>} />
        <Route path="/verify" element={<motion.div variants={variants} initial="initial" animate="animate" exit="exit"><Verify /></motion.div>} />
        <Route path="/my" element={<motion.div variants={variants} initial="initial" animate="animate" exit="exit"><MyResumes /></motion.div>} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <AnimatedRoutes />
      </Layout>
    </BrowserRouter>
  );
}
