import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  calculateTradePlan, 
  getRecommendedStrikes, 
  TradePlanResult,
  StrikeRecommendation
} from '../utils/calculations';
import { db, JournalEntry } from '../utils/db';
import { 
  Target, 
  CheckSquare, 
  Square,
  TrendingUp, 
  TrendingDown, 
  Check, 
  AlertTriangle, 
  Camera, 
  BookOpen, 
  Image as ImageIcon,
  Share2,
  ChevronDown,
  X
} from 'lucide-react';

export const TradePlanner: React.FC = () => {
  // Inputs state (Stage 1)
  const [market, setMarket] = useState<'Nifty' | 'Bank Nifty'>('Nifty');
  const [style, setStyle] = useState<'Option Buyer' | 'Option Seller'>('Option Buyer');
  const [direction, setDirection] = useState<'Long' | 'Short'>('Long');
  const [indexPrice, setIndexPrice] = useState<string>('');
  const [capital, setCapital] = useState<string>('200000');
  const [riskPercent, setRiskPercent] = useState<string>('1');
  const [level, setLevel] = useState<string>(''); // Support if Long, Resistance if Short
  const [marketStructureLevel, setMarketStructureLevel] = useState<string>(''); // Nearest Resistance if Long, Nearest Support if Short
  const [rrr, setRrr] = useState<number>(2);

  // Settings loaded from localStorage
  const [lotSizes, setLotSizes] = useState({ 'Nifty': 65, 'Bank Nifty': 30 });
  const [estimatedMarginPerLot, setEstimatedMarginPerLot] = useState<number>(120000);

  // Checklist state
  const [checklist, setChecklist] = useState({
    trendAligned: false,
    structureConfirmed: false,
  });

  // Stage 1 output state
  const [stage1Analyzed, setStage1Analyzed] = useState(false);
  const [stage1Verdict, setStage1Verdict] = useState<TradePlanResult['verdict']>('MARGINAL SETUP');
  const [indexStop, setIndexStop] = useState(0);
  const [indexTarget, setIndexTarget] = useState(0);
  const [riskPoints, setRiskPoints] = useState(0);
  const [rewardPoints, setRewardPoints] = useState(0);
  const [availableUpside, setAvailableUpside] = useState(0);
  const [requiredUpside, setRequiredUpside] = useState(0);
  const [hasRoom, setHasRoom] = useState(true);
  const [recommendedStrikes, setRecommendedStrikes] = useState<StrikeRecommendation[]>([]);

  // Stage 2 Inputs state
  const [selectedStrikeLabel, setSelectedStrikeLabel] = useState<'Deep ITM' | 'ITM' | 'ATM' | 'OTM' | 'Deep OTM' | null>(null);
  const [entryPremium, setEntryPremium] = useState<string>('');

  // Final computations state (sizing + warnings)
  const [finalPlan, setFinalPlan] = useState<TradePlanResult | null>(null);
  
  // Journaling rationale (optional)
  const [notes, setNotes] = useState('');
  const [screenshot, setScreenshot] = useState<string>(''); // base64
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Load configuration from localStorage on mount
  useEffect(() => {
    const savedNifty = localStorage.getItem('bwc_nifty_lot');
    const savedBank = localStorage.getItem('bwc_banknifty_lot');
    const savedMargin = localStorage.getItem('bwc_margin_per_lot');
    const savedCapital = localStorage.getItem('bwc_default_capital');
    const savedRisk = localStorage.getItem('bwc_default_risk');

    setLotSizes({
      'Nifty': savedNifty ? Number(savedNifty) : 65,
      'Bank Nifty': savedBank ? Number(savedBank) : 30,
    });
    if (savedMargin) setEstimatedMarginPerLot(Number(savedMargin));
    if (savedCapital) setCapital(savedCapital);
    if (savedRisk) setRiskPercent(savedRisk);
  }, []);

  const toggleChecklist = (key: keyof typeof checklist) => {
    setChecklist(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleClearInputs = () => {
    setIndexPrice('');
    setLevel('');
    setMarketStructureLevel('');
    setEntryPremium('');
    setStage1Analyzed(false);
    setSelectedStrikeLabel(null);
    setFinalPlan(null);
    setScreenshot('');
    setNotes('');
    setSaveSuccess(false);
    setChecklist({
      trendAligned: false,
      structureConfirmed: false,
    });
  };

  // Stage 1 Action: Analyze Index Structure & strikes
  const handleAnalyzeIndex = (e: React.FormEvent) => {
    e.preventDefault();
    if (!indexPrice || !level || !marketStructureLevel) {
      alert('Please fill in current index price, stop level, and structure rooms to analyze.');
      return;
    }

    const idxVal = Number(indexPrice);
    const stopVal = Number(level);
    const targetRoomVal = Number(marketStructureLevel);

    // Initial calculations
    let stop = stopVal;
    let rPoints = 0;
    let rewPoints = 0;
    let target = 0;

    if (direction === 'Long') {
      rPoints = idxVal - stopVal;
      rewPoints = rPoints * rrr;
      target = idxVal + rewPoints;
    } else {
      rPoints = stopVal - idxVal;
      rewPoints = rPoints * rrr;
      target = idxVal - rewPoints;
    }

    let avail = 0;
    let req = 0;
    let room = true;

    if (direction === 'Long') {
      avail = targetRoomVal - idxVal;
      req = target - idxVal;
      room = avail >= req;
    } else {
      avail = idxVal - targetRoomVal;
      req = idxVal - target;
      room = avail >= req;
    }

    let verdict: TradePlanResult['verdict'] = 'MARGINAL SETUP';
    if (rPoints <= 0) {
      verdict = 'SKIP TRADE (INVALID LIMITS)';
    } else if (!room) {
      verdict = 'SKIP TRADE (NO ROOM TO TARGET)';
    } else if (rrr >= 2) {
      verdict = 'HIGH QUALITY SETUP';
    } else if (rrr >= 1.5) {
      verdict = 'GOOD SETUP';
    }

    const strikes = getRecommendedStrikes(idxVal, market, direction);

    setIndexStop(stop);
    setIndexTarget(target);
    setRiskPoints(rPoints);
    setRewardPoints(rewPoints);
    setAvailableUpside(avail);
    setRequiredUpside(req);
    setHasRoom(room);
    setStage1Verdict(verdict);
    setRecommendedStrikes(strikes);
    setStage1Analyzed(true);

    // Reset Stage 2 inputs if they were filled
    setSelectedStrikeLabel(null);
    setEntryPremium('');
    setFinalPlan(null);
    setSaveSuccess(false);
  };

  // Stage 2 Action: Select Strike
  const handleSelectStrike = (label: StrikeRecommendation['label']) => {
    setSelectedStrikeLabel(label);
    setEntryPremium('');
    setFinalPlan(null);
    setSaveSuccess(false);
  };

  // Stage 2 Action: Entry Premium Change
  const handlePremiumChange = (val: string) => {
    setEntryPremium(val);
    if (!val || Number(val) <= 0 || !selectedStrikeLabel) {
      setFinalPlan(null);
      return;
    }

    // Run final computations
    const plan = calculateTradePlan({
      market,
      style,
      direction,
      indexPrice: Number(indexPrice),
      capital: Number(capital),
      riskPercent: Number(riskPercent),
      level: Number(level),
      marketStructureLevel: Number(marketStructureLevel),
      entryPremium: Number(val),
      rrr,
      lotSize: lotSizes[market],
      estimatedMarginPerLot,
      selectedStrike: selectedStrikeLabel
    });

    setFinalPlan(plan);
  };

  // Save to Journal database
  const handleSaveToJournal = async () => {
    if (!finalPlan || !selectedStrikeLabel) return;
    setIsSaving(true);

    try {
      const strikeDetails = recommendedStrikes.find(s => s.label === selectedStrikeLabel);

      const entry: JournalEntry = {
        date: new Date().toISOString(),
        market,
        style,
        direction,
        indexPrice: Number(indexPrice),
        entryPremium: Number(entryPremium),
        strike: strikeDetails ? strikeDetails.symbol : `${selectedStrikeLabel} Strike`,
        indexTarget,
        indexStop,
        premiumTarget: finalPlan.options[selectedStrikeLabel]?.estimatedTargetPremium || 0,
        premiumStop: finalPlan.options[selectedStrikeLabel]?.estimatedStopPremium || 0,
        lots: finalPlan.positionSizing.maxLots,
        capitalDeployed: finalPlan.positionSizing.capitalDeployed,
        maxLoss: finalPlan.positionSizing.maxLoss,
        expectedProfit: finalPlan.positionSizing.expectedProfit,
        outcome: 'Pending',
        notes,
        screenshot: screenshot || undefined
      };

      await db.add(entry);
      setSaveSuccess(true);
      setNotes('');
      setScreenshot('');
    } catch (err) {
      console.error(err);
      alert('Failed to save trade to journal.');
    } finally {
      setIsSaving(false);
    }
  };

  // Screenshot image reader
  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1.5 * 1024 * 1024) {
      alert('Screenshot exceeds 1.5MB. Please upload a smaller image.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setScreenshot(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Generate PNG Canvas Image Report
  const handleGenerateReportImage = () => {
    if (!finalPlan || !selectedStrikeLabel) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 840;
    const h = 640;
    canvas.width = w;
    canvas.height = h;

    // Background Gradient (Deep Navy to Black)
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#050a18');
    gradient.addColorStop(1, '#02040a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Board Border
    ctx.strokeStyle = '#1c2e5a';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    // Branding Header
    ctx.fillStyle = '#00f0ff';
    ctx.font = 'bold 22px Outfit, sans-serif';
    ctx.fillText('BLUE WATER CAPITAL', 40, 55);

    ctx.fillStyle = '#64748b';
    ctx.font = '10px Outfit, sans-serif';
    ctx.fillText('DISCIPLINE • RISK MANAGEMENT • CAPITAL PRESERVATION', 40, 75);

    ctx.fillStyle = '#ffffff';
    ctx.font = '13px Outfit, sans-serif';
    ctx.fillText(new Date().toLocaleString(), 600, 55);

    // Divider
    ctx.strokeStyle = 'rgba(28, 46, 90, 0.5)';
    ctx.beginPath();
    ctx.moveTo(40, 95);
    ctx.lineTo(w - 40, 95);
    ctx.stroke();

    // Verdict card block
    const isSkip = stage1Verdict.includes('SKIP');
    ctx.fillStyle = isSkip ? 'rgba(239, 68, 68, 0.08)' : 'rgba(16, 185, 129, 0.08)';
    ctx.fillRect(40, 115, w - 80, 65);
    ctx.strokeStyle = isSkip ? '#ef4444' : '#10b981';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(40, 115, w - 80, 65);

    ctx.fillStyle = isSkip ? '#f87171' : '#34d399';
    ctx.font = 'bold 18px Outfit, sans-serif';
    ctx.fillText(stage1Verdict, 60, 155);

    // Left Columns (Index metrics)
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 11px Outfit, sans-serif';
    ctx.fillText('INDEX STRUCTURE DETAILS', 40, 215);

    ctx.fillStyle = '#ffffff';
    ctx.font = '15px Outfit, sans-serif';
    ctx.fillText(`Market Index: ${market}`, 40, 245);
    ctx.fillText(`Direction: ${direction} Setup`, 40, 275);
    ctx.fillText(`Current Index Level: ${indexPrice}`, 40, 305);
    ctx.fillText(`Support Limit (SL): ${indexStop}`, 40, 335);

    ctx.fillStyle = '#34d399';
    ctx.fillText(`Index Target Level: ${indexTarget.toFixed(1)} (+${rewardPoints} pts)`, 40, 365);

    // Right Columns (Selected Strike & Sizing calculations)
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 11px Outfit, sans-serif';
    ctx.fillText('OPTION STRIKE & POSITION SIZING', 440, 215);

    const strikeDetails = recommendedStrikes.find(s => s.label === selectedStrikeLabel);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`Trade Style: ${style}`, 440, 245);
    ctx.fillText(`Selected Contract: ${strikeDetails ? strikeDetails.symbol : ''} (${selectedStrikeLabel})`, 440, 275);
    ctx.fillText(`Premium Entry Price: ₹${entryPremium}`, 440, 305);
    ctx.fillText(`Delta Coefficient: ${strikeDetails ? strikeDetails.delta.toFixed(2) : '0.50'}`, 440, 335);

    const targetOption = finalPlan.options[selectedStrikeLabel];
    if (targetOption) {
      ctx.fillStyle = '#34d399';
      ctx.fillText(`Cons. Target Estimate: ₹${targetOption.estimatedTargetPremium} (+₹${targetOption.expectedGain})`, 440, 365);
      ctx.fillStyle = '#f87171';
      ctx.fillText(`Cons. Stop Estimate: ₹${targetOption.estimatedStopPremium} (-₹${targetOption.expectedLoss})`, 440, 395);
    }

    // Divider
    ctx.beginPath();
    ctx.moveTo(40, 420);
    ctx.lineTo(w - 40, 420);
    ctx.stroke();

    // Bottom Detailed Sizing Math
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 11px Outfit, sans-serif';
    ctx.fillText('POSITION SIZING ANALYSIS', 40, 450);

    ctx.fillStyle = '#ffffff';
    ctx.font = '14px Outfit, sans-serif';
    ctx.fillText(`Total Risk Budget: ₹${finalPlan.positionSizing.allowedLoss}`, 40, 485);
    ctx.fillText(`Lots Allocation: ${finalPlan.positionSizing.maxLots} Lots (${finalPlan.positionSizing.maxLots * lotSizes[market]} qty)`, 40, 515);
    ctx.fillText(`Theoretical Risk per Lot: ₹${Number((finalPlan.positionSizing.maxLoss / Math.max(1, finalPlan.positionSizing.maxLots)).toFixed(2))}`, 40, 545);

    const capitalNeededText = style === 'Option Seller'
      ? `Margin Capital Deployed: ₹${finalPlan.positionSizing.estimatedMargin}`
      : `Capital Premium Required: ₹${finalPlan.positionSizing.capitalDeployed}`;
    ctx.fillText(capitalNeededText, 40, 575);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 15px Outfit, sans-serif';
    ctx.fillText(`Max Projected Gain: +₹${finalPlan.positionSizing.expectedProfit}`, 440, 485);

    ctx.fillStyle = '#f87171';
    ctx.fillText(`Max Projected Loss: -₹${finalPlan.positionSizing.maxLoss}`, 440, 515);

    ctx.fillStyle = '#00f0ff';
    ctx.fillText(`Risk Capacity Deployed: ${((finalPlan.positionSizing.maxLoss / finalPlan.positionSizing.allowedLoss) * 100).toFixed(1)}%`, 440, 545);

    // Trigger download
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `blue-water-capital-${market}-${direction}-Setup.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Get suitability colors
  const getSuitabilityBadge = (label: StrikeRecommendation['label']) => {
    switch (label) {
      case 'Deep ITM':
        return { text: 'High Probability', style: 'border-brand-emerald bg-brand-emerald/10 text-brand-emeraldLight', recommendation: 'Recommended' };
      case 'ITM':
        return { text: 'Conservative', style: 'border-brand-cyan/60 bg-brand-cyan/10 text-brand-cyan', recommendation: 'Highly Suitable' };
      case 'ATM':
        return { text: 'Balanced', style: 'border-brand-blue bg-brand-blue/15 text-brand-blueLight', recommendation: 'Suitable' };
      case 'OTM':
        return { text: 'Aggressive', style: 'border-brand-red bg-brand-red/10 text-brand-redLight', recommendation: 'Marginal' };
      case 'Deep OTM':
        return { text: 'Highly Aggressive', style: 'border-slate-600 bg-slate-800/20 text-slate-400', recommendation: 'Not Recommended' };
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-4 md:py-6 flex flex-col gap-6 md:gap-8">
      
      {/* Hidden Canvas for Report Generation */}
      <canvas ref={canvasRef} className="hidden" />

      {/* STAGE 1: PARAMETER INPUTS */}
      <form onSubmit={handleAnalyzeIndex} className="glass-panel rounded-3xl p-6 md:p-8 flex flex-col gap-6 relative overflow-hidden">
        {/* Neon blue background glow */}
        <div className="absolute top-0 right-0 w-[250px] h-[250px] rounded-full bg-brand-blue/5 blur-[70px] pointer-events-none" />

        <div className="flex items-center justify-between gap-4 border-b border-brand-border/40 pb-4">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-brand-cyan" />
            <h2 className="text-base font-bold text-white tracking-wider uppercase font-sans">
              Setup Analysis Panel
            </h2>
          </div>
          <button 
            type="button"
            onClick={handleClearInputs}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-brand-black hover:bg-brand-cardHover border border-brand-border text-slate-400 hover:text-white transition uppercase tracking-wider"
          >
            Clear Inputs
          </button>
        </div>

        {/* Selector Toggles (Index, Style, Direction) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Market Index */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Market Index</label>
            <div className="grid grid-cols-2 p-1 bg-brand-black border border-brand-border rounded-xl">
              <button 
                type="button" 
                onClick={() => { setMarket('Nifty'); setStage1Analyzed(false); }} 
                className={`py-2 text-xs font-bold rounded-lg transition-all uppercase tracking-wider ${
                  market === 'Nifty' ? 'bg-gradient-to-r from-brand-blue/15 to-brand-cyan/5 border border-brand-blue/30 text-brand-cyan' : 'text-slate-400 hover:text-white'
                }`}
              >
                Nifty
              </button>
              <button 
                type="button" 
                onClick={() => { setMarket('Bank Nifty'); setStage1Analyzed(false); }} 
                className={`py-2 text-xs font-bold rounded-lg transition-all uppercase tracking-wider ${
                  market === 'Bank Nifty' ? 'bg-gradient-to-r from-brand-blue/15 to-brand-cyan/5 border border-brand-blue/30 text-brand-cyan' : 'text-slate-400 hover:text-white'
                }`}
              >
                Bank Nifty
              </button>
            </div>
          </div>

          {/* Style */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Trading Style</label>
            <div className="grid grid-cols-2 p-1 bg-brand-black border border-brand-border rounded-xl">
              <button 
                type="button" 
                onClick={() => { setStyle('Option Buyer'); setStage1Analyzed(false); }} 
                className={`py-2 text-xs font-bold rounded-lg transition-all uppercase tracking-wider ${
                  style === 'Option Buyer' ? 'bg-gradient-to-r from-brand-blue/15 to-brand-cyan/5 border border-brand-blue/30 text-brand-cyan' : 'text-slate-400 hover:text-white'
                }`}
              >
                Option Buyer
              </button>
              <button 
                type="button" 
                onClick={() => { setStyle('Option Seller'); setStage1Analyzed(false); }} 
                className={`py-2 text-xs font-bold rounded-lg transition-all uppercase tracking-wider ${
                  style === 'Option Seller' ? 'bg-gradient-to-r from-brand-blue/15 to-brand-cyan/5 border border-brand-blue/30 text-brand-cyan' : 'text-slate-400 hover:text-white'
                }`}
              >
                Option Seller
              </button>
            </div>
          </div>

          {/* Direction */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Direction</label>
            <div className="grid grid-cols-2 p-1 bg-brand-black border border-brand-border rounded-xl">
              <button 
                type="button" 
                onClick={() => { setDirection('Long'); setStage1Analyzed(false); }} 
                className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 uppercase tracking-wider ${
                  direction === 'Long' ? 'border border-brand-emerald/30 bg-brand-emeraldDark/20 text-brand-emeraldLight' : 'text-slate-400 hover:text-white'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                Long
              </button>
              <button 
                type="button" 
                onClick={() => { setDirection('Short'); setStage1Analyzed(false); }} 
                className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 uppercase tracking-wider ${
                  direction === 'Short' ? 'border border-brand-red/30 bg-brand-redDark/20 text-brand-redLight' : 'text-slate-400 hover:text-white'
                }`}
              >
                <TrendingDown className="w-3.5 h-3.5" />
                Short
              </button>
            </div>
          </div>
        </div>

        {/* Index levels inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Current Index Price</label>
            <input 
              type="number" 
              placeholder="e.g. 23300"
              required
              value={indexPrice}
              onChange={(e) => { setIndexPrice(e.target.value); setStage1Analyzed(false); }}
              className="bg-brand-black border border-brand-border rounded-xl px-4 py-3.5 text-sm text-white focus:outline-none focus:border-brand-blue transition font-mono"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
              {direction === 'Long' ? 'Support Level (SL)' : 'Resistance Level (SL)'}
            </label>
            <input 
              type="number" 
              placeholder={direction === 'Long' ? 'e.g. 23267' : 'e.g. 23333'}
              required
              value={level}
              onChange={(e) => { setLevel(e.target.value); setStage1Analyzed(false); }}
              className="bg-brand-black border border-brand-border rounded-xl px-4 py-3.5 text-sm text-white focus:outline-none focus:border-brand-blue transition font-mono"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
              {direction === 'Long' ? 'Nearest Resistance (Room)' : 'Nearest Support (Room)'}
            </label>
            <input 
              type="number" 
              placeholder={direction === 'Long' ? 'e.g. 23340' : 'e.g. 23260'}
              required
              value={marketStructureLevel}
              onChange={(e) => { setMarketStructureLevel(e.target.value); setStage1Analyzed(false); }}
              className="bg-brand-black border border-brand-border rounded-xl px-4 py-3.5 text-sm text-white focus:outline-none focus:border-brand-blue transition font-mono"
            />
          </div>
        </div>

        {/* Capital, Risk, and desired R:R */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Trading Capital (₹)</label>
            <input 
              type="number" 
              value={capital}
              onChange={(e) => { setCapital(e.target.value); setStage1Analyzed(false); }}
              className="bg-brand-black border border-brand-border rounded-xl px-4 py-3.5 text-sm text-white focus:outline-none focus:border-brand-blue transition font-mono"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Risk Per Trade (%)</label>
            <input 
              type="number" 
              step="0.1"
              value={riskPercent}
              onChange={(e) => { setRiskPercent(e.target.value); setStage1Analyzed(false); }}
              className="bg-brand-black border border-brand-border rounded-xl px-4 py-3.5 text-sm text-white focus:outline-none focus:border-brand-blue transition font-mono"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Minimum RRR Target</label>
            <div className="relative">
              <select 
                value={rrr}
                onChange={(e) => { setRrr(Number(e.target.value)); setStage1Analyzed(false); }}
                className="w-full bg-brand-black border border-brand-border rounded-xl px-4 py-3.5 text-sm text-white appearance-none focus:outline-none focus:border-brand-blue cursor-pointer"
              >
                <option value={1}>1:1</option>
                <option value={1.5}>1:1.5</option>
                <option value={2}>1:2 (Recommended)</option>
                <option value={3}>1:3</option>
                <option value={4}>1:4</option>
              </select>
              <ChevronDown className="absolute right-4 top-4.5 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Discretionary Checklist */}
        <div className="bg-brand-black/40 rounded-xl p-4 border border-brand-border/40">
          <span className="text-[10px] text-brand-cyan font-bold uppercase tracking-widest block mb-3">
            Discretionary Trader Validations (Optional)
          </span>
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-8">
            <button
              type="button"
              onClick={() => toggleChecklist('trendAligned')}
              className="flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white transition py-1 text-left"
            >
              {checklist.trendAligned ? <CheckSquare className="w-4 h-4 text-brand-cyan animate-pulse" /> : <Square className="w-4 h-4 text-slate-500" />}
              HTF Trend Aligned
            </button>
            <button
              type="button"
              onClick={() => toggleChecklist('structureConfirmed')}
              className="flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white transition py-1 text-left"
            >
              {checklist.structureConfirmed ? <CheckSquare className="w-4 h-4 text-brand-cyan animate-pulse" /> : <Square className="w-4 h-4 text-slate-500" />}
              Candlestick Confirmation
            </button>
          </div>
        </div>

        <button 
          type="submit"
          className="w-full py-4 px-6 bg-gradient-to-r from-brand-blue via-brand-blueLight to-brand-blue text-white font-bold rounded-xl tracking-widest text-xs uppercase hover:shadow-glow-blue transition duration-200"
        >
          Analyze Setup Structure
        </button>
      </form>

      {/* STAGE 1 OUTPUT: VERDICT, SUMMARY, STRIKES LIST */}
      <AnimatePresence>
        {stage1Analyzed && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex flex-col gap-6 md:gap-8"
          >
            {/* Header wave branding separator */}
            <div className="relative w-full h-[1px] bg-brand-border/40 my-1">
              <div className="absolute top-[-5px] left-[50%] translate-x-[-50%] px-3 bg-brand-black border border-brand-border text-[9px] text-brand-cyan font-bold tracking-widest uppercase rounded">
                Structure Results Loaded
              </div>
            </div>

            {/* Verdict Centerpiece Hero Card */}
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className={`glass-panel rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 border-l-8 shadow-glow-blue/5 ${
                stage1Verdict.includes('SKIP') ? 'border-l-brand-red' : 'border-l-brand-cyan'
              }`}
            >
              <div className="flex-1 flex flex-col items-center md:items-start text-center md:text-left">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest block mb-1">
                  Blue Water Decision Verdict
                </span>
                <h3 className={`text-3xl font-black tracking-wider uppercase glow-text-cyan ${
                  stage1Verdict.includes('SKIP') ? 'text-brand-redLight' : 'text-brand-cyan'
                }`}>
                  {stage1Verdict}
                </h3>
                <p className="text-sm text-slate-300 mt-3 max-w-xl leading-relaxed">
                  {stage1Verdict.includes('SKIP') 
                    ? 'Structural boundaries violate safety guidelines. The target-side resistance/support block arrives before your target. Sizing calculation aborted.'
                    : 'The index level exhibits high technical merit with adequate room to target. Proceed to recommended strikes below to enter premium.'}
                </p>
              </div>

              {/* Checklist verification badge */}
              <div className="p-4 bg-brand-black/60 border border-brand-border/60 rounded-2xl flex flex-col items-center justify-center min-w-[150px]">
                <span className="text-[9px] text-slate-400 uppercase tracking-wider block mb-1.5">checks</span>
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  {checklist.trendAligned && checklist.structureConfirmed ? (
                    <>
                      <Check className="w-4 h-4 text-brand-emerald" />
                      Fully Aligned
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4 text-brand-cyan" />
                      Discretionary
                    </>
                  )}
                </span>
              </div>
            </motion.div>

            {/* Target and structural room logs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Index level boundaries */}
              <div className="glass-panel rounded-2xl p-6">
                <span className="text-[10px] text-brand-cyan font-bold uppercase tracking-widest block mb-4 border-b border-brand-border/40 pb-2">
                  Index Trade Targets
                </span>
                <div className="flex flex-col gap-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-medium">Index Entry Level</span>
                    <span className="font-bold text-white font-mono">{indexPrice}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-medium">Index Stop Loss (SL)</span>
                    <span className="font-bold text-brand-redLight font-mono">{indexStop}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-medium">Index Target Level</span>
                    <span className="font-bold text-brand-emeraldLight font-mono">{indexTarget.toFixed(1)}</span>
                  </div>
                  <div className="h-px bg-brand-border/30 my-1" />
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-medium">Required Risk Points</span>
                    <span className="font-bold text-brand-redLight font-mono">-{riskPoints} pts</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-medium">Projected Reward Points</span>
                    <span className="font-bold text-brand-emeraldLight font-mono">+{rewardPoints} pts</span>
                  </div>
                </div>
              </div>

              {/* Structural validation */}
              <div className="glass-panel rounded-2xl p-6">
                <span className="text-[10px] text-brand-cyan font-bold uppercase tracking-widest block mb-4 border-b border-brand-border/40 pb-2">
                  Market Structure Validation
                </span>
                <div className="flex flex-col gap-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-medium">Nearest Structure Block</span>
                    <span className="font-bold text-white font-mono">{marketStructureLevel}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-medium">Available Room to Block</span>
                    <span className="font-bold text-white font-mono">{availableUpside.toFixed(1)} pts</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-medium">Required Room to Target</span>
                    <span className="font-bold text-white font-mono">{requiredUpside.toFixed(1)} pts</span>
                  </div>
                  <div className="h-px bg-brand-border/30 my-1" />
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-medium">Target Room Roomy?</span>
                    <span className={`font-bold font-mono ${hasRoom ? 'text-brand-emeraldLight' : 'text-brand-redLight'}`}>
                      {hasRoom ? 'YES (Room Clear)' : 'NO (Blocked Setup)'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-medium">Risk-Reward Validation</span>
                    <span className={`font-bold font-mono ${rrr >= 2 ? 'text-brand-emeraldLight' : 'text-brand-cyan'}`}>
                      {rrr >= 2 ? '1:2+ COMPLIANT' : 'MARGINAL'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* STRIKE RECOMMENDATION ENGINE */}
            <div className="glass-panel rounded-3xl p-6 md:p-8">
              <div className="mb-4">
                <span className="text-[10px] text-brand-cyan font-bold uppercase tracking-widest block mb-1">
                  Strike Recommendation Engine
                </span>
                <p className="text-xs text-slate-400 leading-normal">
                  Select a recommended strike to proceed. Deep ITM/ITM are conservative options with high delta, while OTM represents higher risk.
                </p>
              </div>

              {/* Strikes table/list */}
              <div className="flex flex-col gap-3">
                {recommendedStrikes.map((strike) => {
                  const details = getSuitabilityBadge(strike.label);
                  const isSelected = selectedStrikeLabel === strike.label;

                  return (
                    <button
                      key={strike.label}
                      type="button"
                      onClick={() => handleSelectStrike(strike.label)}
                      className={`w-full flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 rounded-xl border text-left transition ${
                        isSelected 
                          ? 'bg-gradient-to-r from-brand-blue/15 to-brand-cyan/5 border-brand-cyan shadow-glow-blue/10 scale-[1.01]' 
                          : 'bg-brand-black/60 border-brand-border/60 hover:border-brand-borderHover hover:bg-brand-cardHover/20'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase tracking-wider ${
                          strike.label === 'ATM' ? 'bg-brand-blue text-white' : 'bg-brand-dark border border-brand-border text-slate-300'
                        }`}>
                          {strike.label}
                        </span>
                        <div>
                          <span className="text-sm font-bold text-white font-mono">{strike.symbol}</span>
                          <span className="text-[10px] text-brand-muted block uppercase tracking-wider mt-0.5 font-semibold">
                            Delta {strike.delta.toFixed(2)} • {details?.text}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 mt-2 sm:mt-0 justify-between sm:justify-end">
                        <span className={`px-3 py-1 rounded-lg border text-[10px] font-bold uppercase tracking-widest ${details?.style}`}>
                          {details?.recommendation}
                        </span>
                        
                        {/* Selector check dot */}
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          isSelected ? 'border-brand-cyan bg-brand-cyan text-brand-black' : 'border-slate-600'
                        }`}>
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* STAGE 2: PREMIUM ENTRY PANEL */}
            {selectedStrikeLabel && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel rounded-3xl p-6 md:p-8 border-brand-blue/40 relative overflow-hidden"
              >
                <div className="absolute top-[-50px] right-[-50px] w-[150px] h-[150px] bg-brand-cyan/5 rounded-full blur-[40px] pointer-events-none" />

                <h3 className="text-sm font-bold text-brand-cyan uppercase tracking-wider mb-4 border-b border-brand-border/40 pb-2 flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-brand-black text-[10px] border border-brand-border">{selectedStrikeLabel}</span>
                  Option Premium Entry
                </h3>
                
                <div className="flex flex-col gap-2 max-w-md">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                    Enter Current Premium for {recommendedStrikes.find(s => s.label === selectedStrikeLabel)?.symbol} (₹)
                  </label>
                  <input 
                    type="number"
                    placeholder="e.g. 150"
                    required
                    value={entryPremium}
                    onChange={(e) => handlePremiumChange(e.target.value)}
                    className="bg-brand-black border border-brand-border rounded-xl px-4 py-3.5 text-sm text-white focus:outline-none focus:border-brand-blue transition font-mono"
                  />
                </div>
              </motion.div>
            )}

            {/* FINAL COMPUTATIONS: OPTION MOVEMENT & POSITION SIZING MATH */}
            {finalPlan && selectedStrikeLabel && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col gap-6 md:gap-8"
              >
                
                {/* Warnings card if any triggers */}
                {(finalPlan.warnings.capitalExceeded || finalPlan.warnings.excessiveStop) && (
                  <div className="p-4 bg-brand-redDark/20 border border-brand-red/30 rounded-2xl flex flex-col gap-3">
                    <span className="text-[10px] text-brand-redLight font-bold uppercase tracking-widest flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 animate-pulse" />
                      Critical Risk Safety Flags Triggered
                    </span>
                    <ul className="text-xs text-slate-300 list-disc list-inside flex flex-col gap-1.5 leading-relaxed">
                      {finalPlan.warnings.capitalExceeded && (
                        <li>
                          **Capital Limit Exceeded**: Required sizing deployment (₹{style === 'Option Seller' ? finalPlan.positionSizing.estimatedMargin : finalPlan.positionSizing.capitalDeployed}) exceeds available trading account balance (₹{capital}).
                        </li>
                      )}
                      {finalPlan.warnings.excessiveStop && (
                        <li>
                          **Excessive Stop Loss**: Stop distance is {finalPlan.warnings.excessiveStopPercentage}% of index price. Wider than 1.5% limit. Recommend tighter setup.
                        </li>
                      )}
                    </ul>
                  </div>
                )}

                {/* Option Estimator & Position Sizing columns */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* ATM / selected strike Option movement estimates */}
                  <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] text-brand-cyan font-bold uppercase tracking-widest block mb-4 border-b border-brand-border/40 pb-2">
                        {selectedStrikeLabel} Option Movement Estimates
                      </span>

                      {finalPlan.options[selectedStrikeLabel] && (
                        <div className="flex flex-col gap-4">
                          <div className="grid grid-cols-3 gap-3 text-center">
                            <div className="bg-brand-black/60 p-3 border border-brand-border rounded-xl">
                              <span className="text-[10px] text-slate-400 block mb-1">Premium Entry</span>
                              <span className="text-base font-bold text-white font-mono">₹{entryPremium}</span>
                            </div>
                            <div className="bg-brand-black/60 p-3 border border-brand-border rounded-xl">
                              <span className="text-[10px] text-brand-emeraldLight block mb-1">Cons. Target</span>
                              <span className="text-base font-bold text-brand-emeraldLight font-mono">
                                ₹{finalPlan.options[selectedStrikeLabel].estimatedTargetPremium}
                              </span>
                            </div>
                            <div className="bg-brand-black/60 p-3 border border-brand-border rounded-xl">
                              <span className="text-[10px] text-brand-redLight block mb-1">Cons. Stop</span>
                              <span className="text-base font-bold text-brand-redLight font-mono">
                                ₹{finalPlan.options[selectedStrikeLabel].estimatedStopPremium}
                              </span>
                            </div>
                          </div>

                          <div className="p-4 bg-brand-black/60 rounded-xl border border-brand-border flex items-center justify-between text-xs font-mono">
                            <div>
                              <span className="text-slate-400 block mb-0.5">Projected Gain / Contract</span>
                              <span className="font-bold text-brand-emeraldLight">
                                +₹{finalPlan.options[selectedStrikeLabel].expectedGain}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-slate-400 block mb-0.5">Projected Loss / Contract</span>
                              <span className="font-bold text-brand-redLight">
                                -₹{finalPlan.options[selectedStrikeLabel].expectedLoss}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 p-3 bg-brand-black/20 rounded-xl border border-brand-border/40">
                      <p className="text-[10px] text-brand-muted leading-relaxed uppercase tracking-wider font-semibold">
                        * Note: This is a theoretical approximation based on static delta assumptions. Actual market prices may vary due to time decay (theta), IV crush, or delta acceleration (gamma).
                      </p>
                    </div>
                  </div>

                  {/* Sizing Math Breakdown */}
                  <div className="glass-panel rounded-2xl p-6">
                    <span className="text-[10px] text-brand-cyan font-bold uppercase tracking-widest block mb-4 border-b border-brand-border/40 pb-2">
                      Position Sizing Breakdown
                    </span>

                    {finalPlan.options[selectedStrikeLabel] && (
                      <div className="flex flex-col gap-3 text-xs">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">Risk Budget (Allowed Loss)</span>
                          <span className="font-bold text-white font-mono">₹{finalPlan.positionSizing.allowedLoss}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">Selected Contract Premium</span>
                          <span className="font-bold text-white font-mono">₹{entryPremium}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">Expected Loss per Option (Delta Stop)</span>
                          <span className="font-bold text-brand-redLight font-mono">₹{finalPlan.options[selectedStrikeLabel].expectedLoss}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">{market} Lot Size</span>
                          <span className="font-bold text-white font-mono">{lotSizes[market]} qty</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">Risk per Lot (Option SL &times; Lot)</span>
                          <span className="font-bold text-brand-redLight font-mono">
                            ₹{(finalPlan.options[selectedStrikeLabel].expectedLoss * lotSizes[market]).toFixed(1)}
                          </span>
                        </div>
                        <div className="h-px bg-brand-border/30 my-1" />
                        
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400 font-semibold">Maximum Lots Recommended</span>
                          <span className="font-extrabold text-brand-cyan text-sm font-mono">
                            {finalPlan.positionSizing.maxLots} Lots ({finalPlan.positionSizing.maxLots * lotSizes[market]} qty)
                          </span>
                        </div>
                        
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">
                            {style === 'Option Seller' ? 'Estimated Margin Required' : 'Premium Capital Required'}
                          </span>
                          <span className="font-bold text-white font-mono">
                            ₹{style === 'Option Seller' ? finalPlan.positionSizing.estimatedMargin : finalPlan.positionSizing.capitalDeployed}
                          </span>
                        </div>

                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">Projected Setup Gain</span>
                          <span className="font-bold text-brand-emeraldLight font-mono">
                            +₹{finalPlan.positionSizing.expectedProfit}
                          </span>
                        </div>

                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">Risk Budget Utilization</span>
                          <span className="font-bold text-white font-mono">
                            {finalPlan.positionSizing.maxLots > 0 
                              ? `${((finalPlan.positionSizing.maxLoss / finalPlan.positionSizing.allowedLoss) * 100).toFixed(2)}%` 
                              : '0%'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                </div>

                {/* Save to journal block */}
                <div className="glass-panel rounded-3xl p-6">
                  <span className="text-[10px] text-brand-cyan font-bold uppercase tracking-widest block mb-4 border-b border-brand-border/40 pb-2">
                    Commit setup to Journal (Optional)
                  </span>

                  {saveSuccess ? (
                    <div className="p-6 bg-brand-emeraldDark/20 border border-brand-emerald/30 text-brand-emeraldLight rounded-xl text-center">
                      <Check className="w-8 h-8 mx-auto mb-2 text-brand-emerald" />
                      <h4 className="text-sm font-bold uppercase tracking-wider">Setup successfully logged!</h4>
                      <p className="text-xs text-slate-300 mt-1">Review your journal cards in the Journal tab.</p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4">
                      {/* Notes rationale */}
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Setup observations & trading plan notes</label>
                        <textarea
                          rows={3}
                          placeholder="Note down HTF structure details, key catalysts, volume triggers, or emotional states..."
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          className="w-full bg-brand-black border border-brand-border rounded-xl px-4 py-3.5 text-sm text-white focus:outline-none focus:border-brand-blue transition"
                        />
                      </div>

                      {/* Attach screenshot */}
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="flex items-center gap-2 px-4 py-2.5 bg-brand-black border border-brand-border hover:bg-brand-cardHover rounded-xl text-xs font-semibold text-slate-300 hover:text-white transition uppercase tracking-wider"
                        >
                          <Camera className="w-4 h-4 text-brand-cyan" />
                          Attach Screenshot
                        </button>
                        <input 
                          type="file"
                          ref={fileInputRef}
                          accept="image/*"
                          onChange={handleScreenshotChange}
                          className="hidden"
                        />

                        {screenshot && (
                          <div className="flex items-center gap-2 bg-brand-black/60 border border-brand-border rounded-lg p-1.5 text-xs text-slate-300">
                            <ImageIcon className="w-3.5 h-3.5 text-brand-cyan" />
                            <span className="max-w-[150px] truncate">Image Attached</span>
                            <button 
                              type="button" 
                              onClick={() => setScreenshot('')}
                              className="p-0.5 rounded hover:bg-brand-redDark/20 text-slate-400 hover:text-brand-redLight transition"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Action buttons */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                        <button
                          type="button"
                          onClick={handleGenerateReportImage}
                          className="w-full py-3 px-4 bg-brand-black hover:bg-brand-cardHover text-white font-bold border border-brand-border rounded-xl flex items-center justify-center gap-2 transition uppercase tracking-widest text-xs"
                        >
                          <Share2 className="w-4 h-4 text-brand-cyan" />
                          Download Report Image
                        </button>

                        <button
                          type="button"
                          onClick={handleSaveToJournal}
                          disabled={isSaving}
                          className="w-full py-3 px-4 bg-brand-black hover:bg-brand-cardHover text-brand-cyan font-bold border border-brand-cyan/30 hover:border-brand-cyan rounded-xl flex items-center justify-center gap-2 transition uppercase tracking-widest text-xs"
                        >
                          <BookOpen className="w-4 h-4" />
                          {isSaving ? 'Logging trade setup...' : 'Save setup to journal'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

              </motion.div>
            )}

          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};
