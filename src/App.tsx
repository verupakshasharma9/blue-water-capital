import { useState } from 'react';
import { Background3D } from './components/Background3D';
import { Navbar } from './components/Navbar';
import { TradePlanner } from './components/TradePlanner';
import { Journal } from './components/Journal';
import { Settings } from './components/Settings';
import { AnimatePresence, motion } from 'framer-motion';

function App() {
  const [activeTab, setActiveTab] = useState<'planner' | 'journal' | 'settings'>('planner');
  const [refreshKey, setRefreshKey] = useState(0);

  const handleSettingsChanged = () => {
    // Increment key to trigger state update for children if settings are customized
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="relative min-h-screen text-slate-200 selection:bg-brand-blue/30 selection:text-brand-cyan">
      {/* 3D Moving Ambient Lights & Bull Silhouette Background */}
      <Background3D />

      {/* Floating Animated Header Nav */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Content Area */}
      <main className="relative z-10 w-full pb-16 pt-2">
        <AnimatePresence mode="wait">
          {activeTab === 'planner' && (
            <motion.div
              key={`planner-${refreshKey}`}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
            >
              <TradePlanner />
            </motion.div>
          )}

          {activeTab === 'journal' && (
            <motion.div
              key={`journal-${refreshKey}`}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
            >
              <Journal />
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
            >
              <Settings onSettingsChanged={handleSettingsChanged} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;
