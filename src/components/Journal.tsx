import React, { useState, useEffect } from 'react';
import { db, JournalEntry } from '../utils/db';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Trash2, 
  Calendar, 
  FileText, 
  TrendingUp, 
  TrendingDown, 
  ExternalLink,
  ChevronDown,
  X
} from 'lucide-react';

export const Journal: React.FC = () => {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [marketFilter, setMarketFilter] = useState<'all' | 'Nifty' | 'Bank Nifty'>('all');
  const [directionFilter, setDirectionFilter] = useState<'all' | 'Long' | 'Short'>('all');
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | 'Win' | 'Loss' | 'Breakeven' | 'Pending'>('all');
  
  // High-res screenshot preview modal state
  const [activeScreenshot, setActiveScreenshot] = useState<string | null>(null);

  const fetchJournalEntries = async () => {
    try {
      const data = await db.getAll();
      setEntries(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchJournalEntries();
  }, []);

  const handleDelete = async (id: number) => {
    if (confirm('Delete this journal entry permanently?')) {
      try {
        await db.delete(id);
        fetchJournalEntries();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const updateOutcome = async (id: number, outcome: JournalEntry['outcome']) => {
    try {
      const all = await db.getAll();
      const target = all.find(e => e.id === id);
      if (target) {
        target.outcome = outcome;
        await db.importData(all);
        fetchJournalEntries();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Filter logic
  const filteredEntries = entries.filter((entry) => {
    const matchesSearch = 
      entry.notes.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.strike.toLowerCase().includes(searchTerm.toLowerCase());
      
    const matchesMarket = marketFilter === 'all' || entry.market === marketFilter;
    const matchesDirection = directionFilter === 'all' || entry.direction === directionFilter;
    const matchesOutcome = outcomeFilter === 'all' || entry.outcome === outcomeFilter;

    return matchesSearch && matchesMarket && matchesDirection && matchesOutcome;
  });

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6">
      
      {/* Search and Filters Toolbar */}
      <div className="glass-panel rounded-2xl p-4 md:p-6 mb-8 flex flex-col gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-3.5 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search notes or strikes (e.g. 23450 CE)..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-brand-black/60 border border-brand-border rounded-xl pl-11 pr-4 py-3 text-sm text-white focus:outline-none focus:border-brand-blue transition"
          />
        </div>

        <div className="grid grid-cols-3 gap-2 md:gap-4">
          {/* Market filter */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Market</span>
            <div className="relative">
              <select 
                value={marketFilter} 
                onChange={(e) => setMarketFilter(e.target.value as any)}
                className="w-full bg-brand-black/60 border border-brand-border rounded-xl px-3 py-2.5 text-xs text-white appearance-none focus:outline-none focus:border-brand-blue cursor-pointer"
              >
                <option value="all">All Markets</option>
                <option value="Nifty">Nifty</option>
                <option value="Bank Nifty">Bank Nifty</option>
              </select>
              <ChevronDown className="absolute right-3 top-3 w-3 h-3 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Direction filter */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Direction</span>
            <div className="relative">
              <select 
                value={directionFilter} 
                onChange={(e) => setDirectionFilter(e.target.value as any)}
                className="w-full bg-brand-black/60 border border-brand-border rounded-xl px-3 py-2.5 text-xs text-white appearance-none focus:outline-none focus:border-brand-blue cursor-pointer"
              >
                <option value="all">All Directions</option>
                <option value="Long">Long</option>
                <option value="Short">Short</option>
              </select>
              <ChevronDown className="absolute right-3 top-3 w-3 h-3 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Outcome filter */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Outcome</span>
            <div className="relative">
              <select 
                value={outcomeFilter} 
                onChange={(e) => setOutcomeFilter(e.target.value as any)}
                className="w-full bg-brand-black/60 border border-brand-border rounded-xl px-3 py-2.5 text-xs text-white appearance-none focus:outline-none focus:border-brand-blue cursor-pointer"
              >
                <option value="all">All Outcomes</option>
                <option value="Win">Win</option>
                <option value="Loss">Loss</option>
                <option value="Breakeven">Breakeven</option>
                <option value="Pending">Pending</option>
              </select>
              <ChevronDown className="absolute right-3 top-3 w-3 h-3 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Journal Grid */}
      {filteredEntries.length === 0 ? (
        <div className="text-center py-12 glass-panel rounded-2xl border-dashed">
          <FileText className="w-10 h-10 text-slate-500 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">No journal logs match your query.</p>
          <p className="text-xs text-brand-muted mt-1 uppercase tracking-wider">Log trade plans in the Trade Planner page.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <AnimatePresence>
            {filteredEntries.map((entry) => {
              const isLong = entry.direction === 'Long';
              const isWin = entry.outcome === 'Win';
              const isLoss = entry.outcome === 'Loss';
              const isBreakeven = entry.outcome === 'Breakeven';
              const isPending = entry.outcome === 'Pending';

              let outcomeColor = 'border-slate-500 bg-slate-500/10 text-slate-400';
              if (isWin) outcomeColor = 'border-brand-emerald bg-brand-emeraldDark/20 text-brand-emeraldLight';
              if (isLoss) outcomeColor = 'border-brand-red bg-brand-redDark/20 text-brand-redLight';
              if (isBreakeven) outcomeColor = 'border-brand-cyan bg-brand-cyan/10 text-brand-cyan';
              if (isPending) outcomeColor = 'border-brand-blue bg-brand-blue/20 text-brand-blueLight animate-pulse';

              return (
                <motion.div 
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  key={entry.id}
                  className="glass-panel hover:border-brand-borderHover rounded-2xl overflow-hidden flex flex-col"
                >
                  {/* Card Header */}
                  <div className="p-4 bg-brand-black/40 border-b border-brand-border/40 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg border ${
                        isLong 
                          ? 'border-brand-emerald/20 bg-brand-emerald/5 text-brand-emerald' 
                          : 'border-brand-red/20 bg-brand-red/5 text-brand-red'
                      }`}>
                        {isLong ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white flex items-center gap-1.5">
                          {entry.market} • <span className="text-brand-cyan font-bold">{entry.strike}</span>
                        </h4>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold mt-0.5 uppercase">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{new Date(entry.date).toLocaleString()}</span>
                          <span className="px-1.5 py-0.5 rounded bg-brand-black border border-brand-border">{entry.style}</span>
                        </div>
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => entry.id && handleDelete(entry.id)}
                      className="p-2 rounded-lg bg-brand-black hover:bg-brand-redDark/20 hover:text-brand-redLight border border-brand-border text-slate-400 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Calculations Details */}
                  <div className="p-4 grid grid-cols-3 gap-3 border-b border-brand-border/40 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5 uppercase tracking-wider">Index Entry</span>
                      <span className="font-semibold text-white font-mono">{entry.indexPrice}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5 uppercase tracking-wider">Index Target</span>
                      <span className="font-semibold text-brand-emeraldLight font-mono">{entry.indexTarget}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5 uppercase tracking-wider">Index Stop</span>
                      <span className="font-semibold text-brand-redLight font-mono">{entry.indexStop}</span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5 uppercase tracking-wider">Premium Entry</span>
                      <span className="font-semibold text-white font-mono">₹{entry.entryPremium}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5 uppercase tracking-wider">Cons. Target</span>
                      <span className="font-semibold text-brand-emeraldLight font-mono font-bold">₹{entry.premiumTarget}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5 uppercase tracking-wider">Cons. Stop</span>
                      <span className="font-semibold text-brand-redLight font-mono font-bold">₹{entry.premiumStop}</span>
                    </div>
                  </div>

                  {/* Sizing Details */}
                  <div className="p-4 bg-brand-black/20 border-b border-brand-border/40 grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block mb-1 uppercase tracking-wider">Risk / Profit</span>
                      <div className="flex gap-1.5 font-bold font-mono">
                        <span className="text-brand-redLight">-₹{entry.maxLoss}</span>
                        <span className="text-slate-500">/</span>
                        <span className="text-brand-emeraldLight">+₹{entry.expectedProfit}</span>
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block mb-1 uppercase tracking-wider">Lots Deployed</span>
                      <span className="font-semibold text-white font-mono">
                        {entry.lots} Lots <span className="text-slate-400 font-sans font-normal">({entry.capitalDeployed > 0 ? `₹${entry.capitalDeployed}` : `₹${entry.lots * 120000} Margin`})</span>
                      </span>
                    </div>
                  </div>

                  {/* Screenshots & Notes */}
                  <div className="p-4 flex-1 flex flex-col gap-3">
                    {entry.notes && (
                      <div className="text-xs text-slate-300 leading-relaxed bg-brand-black/40 rounded-xl p-3 border border-brand-border/40 max-h-[100px] overflow-y-auto whitespace-pre-wrap">
                        {entry.notes}
                      </div>
                    )}

                    {entry.screenshot && (
                      <div className="relative group rounded-xl overflow-hidden border border-brand-border bg-brand-black max-h-[120px] aspect-video">
                        <img 
                          src={entry.screenshot} 
                          alt="Trade setup screenshot" 
                          className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-brand-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-200">
                          <button
                            onClick={() => entry.screenshot && setActiveScreenshot(entry.screenshot)}
                            className="p-2 rounded-lg bg-brand-black border border-brand-border text-white flex items-center gap-1.5 text-xs font-semibold"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            View Image
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Outcome Select & Status Bar */}
                  <div className="p-4 bg-brand-black/40 border-t border-brand-border/40 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Outcome Verdict</span>
                    
                    <div className="flex items-center gap-2">
                      <select 
                        value={entry.outcome}
                        onChange={(e) => entry.id && updateOutcome(entry.id, e.target.value as any)}
                        className={`border rounded-lg px-2.5 py-1 text-xs font-bold ${outcomeColor} appearance-none cursor-pointer pr-7 relative focus:outline-none`}
                        style={{
                          backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' viewBox='0 0 24 24' stroke='rgba(255,255,255,0.4)' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'></polyline></svg>")`,
                          backgroundRepeat: 'no-repeat',
                          backgroundPosition: 'right 8px center',
                          backgroundSize: '12px'
                        }}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Win">Win</option>
                        <option value="Loss">Loss</option>
                        <option value="Breakeven">Breakeven</option>
                      </select>
                    </div>
                  </div>

                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Screenshot Modal Viewer */}
      {activeScreenshot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-black/90 backdrop-blur-sm">
          <div className="relative glass-panel-glow border-brand-border/50 rounded-2xl overflow-hidden max-w-4xl w-full flex flex-col">
            <div className="p-4 bg-brand-black border-b border-brand-border/40 flex items-center justify-between">
              <span className="text-xs font-bold text-brand-cyan uppercase tracking-widest">Trade Setup Review</span>
              <button 
                onClick={() => setActiveScreenshot(null)}
                className="p-1 rounded-lg bg-brand-black border border-brand-border text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-2 flex-1 flex justify-center bg-brand-black max-h-[80vh]">
              <img 
                src={activeScreenshot} 
                alt="Enlarged screenshot" 
                className="max-h-[70vh] object-contain rounded-lg shadow-2xl"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
