import React from 'react';
import { motion } from 'framer-motion';
import { Target, BookOpen, Sliders, Shield } from 'lucide-react';

interface NavbarProps {
  activeTab: 'planner' | 'journal' | 'settings';
  setActiveTab: (tab: 'planner' | 'journal' | 'settings') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab }) => {
  const navItems = [
    { id: 'planner', label: 'Trade Planner', icon: Target },
    { id: 'journal', label: 'Journal', icon: BookOpen },
    { id: 'settings', label: 'Settings', icon: Sliders },
  ] as const;

  return (
    <header className="sticky top-0 z-40 w-full px-4 pt-4 md:pt-6 pb-2">
      <div className="mx-auto max-w-5xl glass-panel rounded-2xl px-4 py-3 md:px-6 md:py-4 flex flex-col md:flex-row items-center justify-between gap-4 relative overflow-hidden">
        
        {/* Subtle Wave Watermark in Header Background */}
        <div className="absolute inset-0 w-full h-full opacity-[0.04] pointer-events-none select-none">
          <svg className="w-[200%] h-full animate-wave-slow" viewBox="0 0 1200 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 60 C 150 100, 300 20, 450 60 C 600 100, 750 20, 900 60 C 1050 100, 1200 20, 1350 60 L 1350 120 L 0 120 Z" fill="currentColor" className="text-brand-blue" />
            <path d="M0 70 C 120 40, 240 90, 360 70 C 480 50, 600 100, 720 70 C 840 40, 960 90, 1080 70 L 1080 120 L 0 120 Z" fill="currentColor" className="text-brand-cyan" />
          </svg>
        </div>

        {/* Branding Area */}
        <div className="flex items-center gap-3 z-10">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-blue to-brand-cyan shadow-glow-blue">
            <Shield className="w-5 h-5 text-brand-black stroke-[2.5]" />
            <motion.div 
              className="absolute inset-0 rounded-xl border border-white/20"
              animate={{ opacity: [0.4, 0.8, 0.4] }}
              transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
            />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold tracking-wider text-white uppercase font-sans">
              Blue Water <span className="text-brand-cyan">Capital</span>
            </span>
            
            {/* Subtitle with a tiny animated wave line */}
            <div className="flex flex-col mt-0.5">
              <span className="text-[9px] md:text-[10px] tracking-widest text-brand-muted uppercase font-semibold">
                Discipline • Risk Management • Capital Preservation
              </span>
              
              {/* Subtle animated ocean blue line */}
              <div className="relative w-full h-[1.5px] bg-brand-border/30 mt-1 overflow-hidden rounded-full">
                <motion.div 
                  className="absolute top-0 left-0 h-full w-[30%] bg-gradient-to-r from-brand-blue to-brand-cyan"
                  animate={{ left: ['-30%', '100%'] }}
                  transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Animated Navigation Tabs */}
        <nav className="flex items-center p-1 bg-brand-black/40 rounded-xl border border-brand-border/60 w-full md:w-auto overflow-hidden z-10">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className="relative flex items-center justify-center gap-2 flex-1 md:flex-none px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200 text-slate-400 hover:text-white"
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTabGlow"
                    className="absolute inset-0 bg-gradient-to-r from-brand-blue/15 to-brand-cyan/5 border border-brand-blue/30 rounded-lg shadow-glow-blue/10"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <Icon className={`w-4 h-4切换 transition-colors ${isActive ? 'text-brand-cyan' : 'text-slate-400'}`} />
                <span className={`transition-colors ${isActive ? 'text-white font-bold' : ''}`}>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
