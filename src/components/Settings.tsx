import React, { useState, useEffect } from 'react';
import { db, JournalEntry } from '../utils/db';
import { motion } from 'framer-motion';
import { 
  Download, 
  Upload, 
  Trash2, 
  Sliders, 
  RefreshCw,
  Check, 
  AlertTriangle 
} from 'lucide-react';

interface SettingsProps {
  onSettingsChanged: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ onSettingsChanged }) => {
  const [niftyLotSize, setNiftyLotSize] = useState<number>(65);
  const [bankNiftyLotSize, setBankNiftyLotSize] = useState<number>(30);
  const [marginPerLot, setMarginPerLot] = useState<number>(120000);
  const [defaultCapital, setDefaultCapital] = useState<number>(200000);
  const [defaultRisk, setDefaultRisk] = useState<number>(1);
  
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  useEffect(() => {
    // Load config from localStorage
    const savedNifty = localStorage.getItem('bwc_nifty_lot');
    const savedBank = localStorage.getItem('bwc_banknifty_lot');
    const savedMargin = localStorage.getItem('bwc_margin_per_lot');
    const savedCapital = localStorage.getItem('bwc_default_capital');
    const savedRisk = localStorage.getItem('bwc_default_risk');

    if (savedNifty) setNiftyLotSize(Number(savedNifty));
    if (savedBank) setBankNiftyLotSize(Number(savedBank));
    if (savedMargin) setMarginPerLot(Number(savedMargin));
    if (savedCapital) setDefaultCapital(Number(savedCapital));
    if (savedRisk) setDefaultRisk(Number(savedRisk));
  }, []);

  const saveConfig = (
    nifty: number, 
    bank: number, 
    margin: number, 
    capital: number,
    risk: number
  ) => {
    localStorage.setItem('bwc_nifty_lot', nifty.toString());
    localStorage.setItem('bwc_banknifty_lot', bank.toString());
    localStorage.setItem('bwc_margin_per_lot', margin.toString());
    localStorage.setItem('bwc_default_capital', capital.toString());
    localStorage.setItem('bwc_default_risk', risk.toString());
    
    showStatus('success', 'Configuration saved successfully');
    onSettingsChanged();
  };

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  // Export journal entries to JSON
  const handleExport = async () => {
    try {
      const data = await db.getAll();
      if (data.length === 0) {
        showStatus('error', 'No journal entries to export');
        return;
      }
      const dataStr = JSON.stringify(data, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `blue-water-capital-journal-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      showStatus('success', `Exported ${data.length} entries successfully`);
    } catch (error) {
      showStatus('error', 'Failed to export data');
    }
  };

  // Import journal entries from JSON file
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const fileContent = event.target?.result as string;
        const parsedData = JSON.parse(fileContent);

        if (!Array.isArray(parsedData)) {
          showStatus('error', 'Invalid file format. Backup must be a JSON array.');
          return;
        }

        // Validate basic properties of a journal entry
        const isValid = parsedData.every(item => 
          item.date && 
          item.market && 
          item.direction && 
          item.style &&
          item.strike
        );

        if (!isValid) {
          showStatus('error', 'Invalid database structure. Some fields are missing.');
          return;
        }

        await db.importData(parsedData as JournalEntry[]);
        showStatus('success', `Imported ${parsedData.length} entries successfully. Reloading journal.`);
        onSettingsChanged();
      } catch (err) {
        showStatus('error', 'Error parsing backup file. Make sure it is valid JSON.');
      }
    };
    reader.readAsText(file);
    // Reset input
    e.target.value = '';
  };

  // Clear entire journal database
  const handleClearJournal = async () => {
    try {
      await db.clearAll();
      showStatus('success', 'All journal data has been cleared');
      setShowClearConfirm(false);
      onSettingsChanged();
    } catch (error) {
      showStatus('error', 'Failed to clear journal');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.3 }}
      className="w-full max-w-2xl mx-auto px-4 py-6"
    >
      <div className="flex items-center gap-3 mb-6">
        <Sliders className="w-6 h-6 text-brand-cyan" />
        <h2 className="text-xl font-bold text-white tracking-wide uppercase font-sans">System Configuration</h2>
      </div>

      {/* Status Alert Banner */}
      {statusMessage && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`mb-6 p-4 rounded-xl flex items-center gap-3 border ${
            statusMessage.type === 'success' 
              ? 'bg-brand-emeraldDark/30 border-brand-emerald/30 text-brand-emeraldLight' 
              : 'bg-brand-redDark/30 border-brand-red/30 text-brand-redLight'
          }`}
        >
          {statusMessage.type === 'success' ? <Check className="w-5 h-5 flex-shrink-0" /> : <AlertTriangle className="w-5 h-5 flex-shrink-0" />}
          <span className="text-sm font-medium">{statusMessage.text}</span>
        </motion.div>
      )}

      {/* Lot Sizes & Capital Defaults */}
      <div className="glass-panel rounded-2xl p-6 mb-6">
        <h3 className="text-sm font-semibold text-brand-cyan uppercase tracking-wider mb-4 border-b border-brand-border/40 pb-2">
          Market & Sizing Settings
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
          {/* Nifty Lot Size */}
          <div className="flex flex-col gap-2">
            <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Nifty Lot Size</label>
            <input 
              type="number"
              value={niftyLotSize}
              onChange={(e) => setNiftyLotSize(Math.max(1, Number(e.target.value)))}
              className="bg-brand-black border border-brand-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-blue transition font-mono"
            />
          </div>

          {/* Bank Nifty Lot Size */}
          <div className="flex flex-col gap-2">
            <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Bank Nifty Lot Size</label>
            <input 
              type="number"
              value={bankNiftyLotSize}
              onChange={(e) => setBankNiftyLotSize(Math.max(1, Number(e.target.value)))}
              className="bg-brand-black border border-brand-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-blue transition font-mono"
            />
          </div>

          {/* Default Starting Capital */}
          <div className="flex flex-col gap-2">
            <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Default Starting Capital (₹)</label>
            <input 
              type="number"
              value={defaultCapital}
              onChange={(e) => setDefaultCapital(Math.max(100, Number(e.target.value)))}
              className="bg-brand-black border border-brand-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-blue transition font-mono"
            />
          </div>

          {/* Default Risk Per Trade */}
          <div className="flex flex-col gap-2">
            <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Default Risk per Trade (%)</label>
            <input 
              type="number"
              step="0.1"
              value={defaultRisk}
              onChange={(e) => setDefaultRisk(Math.max(0.1, Number(e.target.value)))}
              className="bg-brand-black border border-brand-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-blue transition font-mono"
            />
          </div>
        </div>

        {/* Option Seller Estimated Margin */}
        <div className="flex flex-col gap-2 mb-6">
          <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider flex items-center gap-1.5">
            Seller Lot Margin Requirement (₹)
            <span className="text-[10px] text-brand-muted font-normal uppercase tracking-normal">(Used for Seller warnings)</span>
          </label>
          <input 
            type="number"
            value={marginPerLot}
            onChange={(e) => setMarginPerLot(Math.max(1000, Number(e.target.value)))}
            className="bg-brand-black border border-brand-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-blue transition font-mono"
          />
        </div>

        <button
          onClick={() => saveConfig(niftyLotSize, bankNiftyLotSize, marginPerLot, defaultCapital, defaultRisk)}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-brand-blue to-brand-blueLight text-white font-semibold rounded-xl hover:shadow-glow-blue transition duration-200 uppercase tracking-wider text-xs"
        >
          <RefreshCw className="w-4 h-4" />
          Update Settings
        </button>
      </div>

      {/* Backup & Restore Data */}
      <div className="glass-panel rounded-2xl p-6 mb-6">
        <h3 className="text-sm font-semibold text-brand-cyan uppercase tracking-wider mb-4 border-b border-brand-border/40 pb-2">
          Backup & Recovery
        </h3>
        <p className="text-xs text-slate-400 mb-5 leading-relaxed">
          Your journal is stored strictly inside your browser's local sandbox. To prevent losing logs if you clear browser cookies or switch devices, use export and import.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Export Button */}
          <button
            onClick={handleExport}
            className="flex items-center justify-center gap-2 py-3 px-4 bg-brand-black hover:bg-brand-cardHover text-white font-medium border border-brand-border rounded-xl transition uppercase tracking-wider text-xs"
          >
            <Download className="w-4 h-4 text-brand-cyan" />
            Export Journal
          </button>

          {/* Import Button Wrapper */}
          <label className="flex items-center justify-center gap-2 py-3 px-4 bg-brand-black hover:bg-brand-cardHover text-white font-medium border border-brand-border rounded-xl cursor-pointer transition uppercase tracking-wider text-xs">
            <Upload className="w-4 h-4 text-brand-cyan" />
            <span>Import Backup</span>
            <input 
              type="file" 
              accept=".json"
              onChange={handleImport}
              className="hidden" 
            />
          </label>
        </div>
      </div>

      {/* Data Destruction */}
      <div className="glass-panel border-brand-red/20 rounded-2xl p-6">
        <h3 className="text-sm font-semibold text-brand-redLight uppercase tracking-wider mb-4 border-b border-brand-red/10 pb-2">
          Danger Zone
        </h3>
        
        {!showClearConfirm ? (
          <button
            onClick={() => setShowClearConfirm(true)}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-brand-redDark/20 hover:bg-brand-redDark/40 text-brand-redLight font-medium border border-brand-red/20 rounded-xl transition uppercase tracking-wider text-xs"
          >
            <Trash2 className="w-4 h-4" />
            Wipe Journal Database
          </button>
        ) : (
          <div className="p-4 bg-brand-redDark/10 border border-brand-red/30 rounded-xl">
            <h4 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-brand-red" />
              Are you absolutely sure?
            </h4>
            <p className="text-xs text-slate-300 mb-4 leading-normal">
              This action will permanently delete all trade logs and uploaded screenshots from your local storage. This is irreversible.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleClearJournal}
                className="flex-1 py-2 px-3 bg-brand-red text-white text-xs font-bold rounded-lg hover:bg-red-600 transition uppercase tracking-wider"
              >
                Yes, Wipe Database
              </button>
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2 px-3 bg-brand-black text-slate-300 text-xs font-medium border border-brand-border rounded-lg hover:bg-brand-card transition uppercase tracking-wider"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
