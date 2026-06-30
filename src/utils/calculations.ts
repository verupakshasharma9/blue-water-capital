export interface TradePlanInputs {
  market: 'Nifty' | 'Bank Nifty';
  style: 'Option Buyer' | 'Option Seller';
  direction: 'Long' | 'Short';
  indexPrice: number;
  capital: number;
  riskPercent: number;
  level: number; // Support if Long, Resistance if Short
  marketStructureLevel: number; // Nearest Resistance if Long, Nearest Support if Short
  entryPremium: number;
  rrr: number;
  lotSize: number;
  estimatedMarginPerLot?: number; // Optional, defaulted in settings (e.g., 120000 for Seller)
  selectedStrike?: 'Deep ITM' | 'ITM' | 'ATM' | 'OTM' | 'Deep OTM';
}

export interface StrikeRecommendation {
  label: 'Deep ITM' | 'ITM' | 'ATM' | 'OTM' | 'Deep OTM';
  strikePrice: number;
  optionType: 'CE' | 'PE';
  symbol: string;
  delta: number;
}

export interface OptionEstimationResult {
  delta: number;
  entryPremium: number;
  estimatedTargetPremium: number;
  estimatedStopPremium: number;
  expectedGain: number;
  expectedLoss: number;
}

export interface TradePlanResult {
  indexStop: number;
  indexTarget: number;
  riskPoints: number;
  rewardPoints: number;
  availableUpside: number; // Available room
  requiredUpside: number;  // Required room
  hasRoom: boolean;
  verdict: 'HIGH QUALITY SETUP' | 'GOOD SETUP' | 'MARGINAL SETUP' | 'SKIP TRADE (NO ROOM TO TARGET)' | 'SKIP TRADE (INVALID LIMITS)';
  options: Record<string, OptionEstimationResult>; // key is strike label
  positionSizing: {
    allowedLoss: number;
    maxLots: number;
    maxContracts: number;
    capitalDeployed: number; // premium deployed
    estimatedMargin: number; // margin needed if seller
    maxLoss: number;
    expectedProfit: number;
  };
  warnings: {
    excessiveStop: boolean;
    excessiveStopPercentage: number;
    capitalExceeded: boolean;
  };
}

export function getRecommendedStrikes(
  indexPrice: number,
  market: 'Nifty' | 'Bank Nifty',
  direction: 'Long' | 'Short'
): StrikeRecommendation[] {
  const step = market === 'Nifty' ? 50 : 100;
  const atm = Math.round(indexPrice / step) * step;
  const optionType = direction === 'Long' ? 'CE' : 'PE';

  const strikeLabels: { label: StrikeRecommendation['label']; offsetMultiplier: number; delta: number }[] = [
    { label: 'Deep ITM', offsetMultiplier: -2, delta: 0.85 },
    { label: 'ITM', offsetMultiplier: -1, delta: 0.70 },
    { label: 'ATM', offsetMultiplier: 0, delta: 0.50 },
    { label: 'OTM', offsetMultiplier: 1, delta: 0.35 },
    { label: 'Deep OTM', offsetMultiplier: 2, delta: 0.20 },
  ];

  return strikeLabels.map(({ label, offsetMultiplier, delta }) => {
    // For CE (Long), ITM is lower strike (-offset), OTM is higher strike (+offset)
    // For PE (Short), ITM is higher strike (+offset), OTM is lower strike (-offset)
    const directionMultiplier = direction === 'Long' ? 1 : -1;
    const strikePrice = atm + offsetMultiplier * step * directionMultiplier;
    
    return {
      label,
      strikePrice,
      optionType,
      symbol: `${strikePrice} ${optionType}`,
      delta,
    };
  });
}

export function calculateTradePlan(inputs: TradePlanInputs): TradePlanResult {
  const {
    market,
    style,
    direction,
    indexPrice,
    capital,
    riskPercent,
    level,
    marketStructureLevel,
    entryPremium,
    rrr,
    lotSize,
    estimatedMarginPerLot = 120000,
    selectedStrike = 'ATM',
  } = inputs;

  // 1. Calculate Target and Stop Loss on the Index
  let indexStop = level;
  let riskPoints = 0;
  let rewardPoints = 0;
  let indexTarget = 0;

  if (direction === 'Long') {
    riskPoints = indexPrice - level;
    rewardPoints = riskPoints * rrr;
    indexTarget = indexPrice + rewardPoints;
  } else {
    riskPoints = level - indexPrice;
    rewardPoints = riskPoints * rrr;
    indexTarget = indexPrice - rewardPoints;
  }

  // 2. Validate Market Structure Room (Nearest Support/Resistance Check)
  let availableUpside = 0;
  let requiredUpside = 0;
  let hasRoom = true;

  if (direction === 'Long') {
    availableUpside = marketStructureLevel - indexPrice;
    requiredUpside = indexTarget - indexPrice;
    hasRoom = availableUpside >= requiredUpside;
  } else {
    availableUpside = indexPrice - marketStructureLevel;
    requiredUpside = indexPrice - indexTarget;
    hasRoom = availableUpside >= requiredUpside;
  }

  // 3. Trade Verdict
  let verdict: TradePlanResult['verdict'] = 'MARGINAL SETUP';
  if (riskPoints <= 0) {
    verdict = 'SKIP TRADE (INVALID LIMITS)';
  } else if (!hasRoom) {
    verdict = 'SKIP TRADE (NO ROOM TO TARGET)';
  } else if (rrr >= 2) {
    verdict = 'HIGH QUALITY SETUP';
  } else if (rrr >= 1.5) {
    verdict = 'GOOD SETUP';
  }

  // 4. Option Estimation for all 5 recommendations
  const strikes = getRecommendedStrikes(indexPrice, market, direction);
  const options: Record<string, OptionEstimationResult> = {};

  strikes.forEach((strike) => {
    const delta = strike.delta;
    let expectedGain = 0;
    let expectedLoss = 0;
    let estimatedTargetPremium = 0;
    let estimatedStopPremium = 0;

    if (style === 'Option Buyer') {
      // Buyer wants index to move in trade direction
      expectedGain = rewardPoints * delta;
      expectedLoss = riskPoints * delta;
      estimatedTargetPremium = entryPremium + expectedGain;
      estimatedStopPremium = Math.max(0.5, entryPremium - expectedLoss);
    } else {
      // Seller wants index to move in trade direction (causing premium decay)
      expectedGain = rewardPoints * delta; // premium decreases, which is profit
      expectedLoss = riskPoints * delta;   // premium increases, which is loss
      estimatedTargetPremium = Math.max(0.5, entryPremium - expectedGain);
      estimatedStopPremium = entryPremium + expectedLoss;
    }

    // Capture standard absolute gain/loss for calculations
    options[strike.label] = {
      delta,
      entryPremium,
      estimatedTargetPremium: Number(estimatedTargetPremium.toFixed(2)),
      estimatedStopPremium: Number(estimatedStopPremium.toFixed(2)),
      expectedGain: Number(Math.abs(entryPremium - estimatedTargetPremium).toFixed(2)),
      expectedLoss: Number(Math.abs(estimatedStopPremium - entryPremium).toFixed(2)),
    };
  });

  // 5. Position Sizing
  // Size position based on the selected option strike (defaults to ATM)
  const targetOption = options[selectedStrike];
  const expectedLossPerUnit = targetOption ? targetOption.expectedLoss : (riskPoints * 0.5);

  const allowedLoss = capital * (riskPercent / 100);
  
  let maxContracts = 0;
  let maxLots = 0;
  let capitalDeployed = 0;
  let estimatedMargin = 0;
  let maxLoss = 0;
  let expectedProfit = 0;

  if (expectedLossPerUnit > 0) {
    maxContracts = allowedLoss / expectedLossPerUnit;
    maxLots = Math.floor(maxContracts / lotSize);
    
    if (maxLots > 0) {
      const totalUnits = maxLots * lotSize;
      capitalDeployed = totalUnits * entryPremium;
      
      if (style === 'Option Seller') {
        estimatedMargin = maxLots * estimatedMarginPerLot;
      }
      
      maxLoss = totalUnits * expectedLossPerUnit;
      expectedProfit = totalUnits * (targetOption ? targetOption.expectedGain : (rewardPoints * 0.5));
    }
  }

  // 6. Risk Warnings
  const excessiveStopPercentage = (riskPoints / indexPrice) * 100;
  // Intraday stop exceeding 1.5% of index price is considered excessive
  const excessiveStop = excessiveStopPercentage > 1.5;

  // Warn if total required funds (premium for buying, margin for selling) exceed capital
  const fundsRequired = style === 'Option Seller' ? estimatedMargin : capitalDeployed;
  const capitalExceeded = fundsRequired > capital;

  return {
    indexStop,
    indexTarget,
    riskPoints,
    rewardPoints,
    availableUpside,
    requiredUpside,
    hasRoom,
    verdict,
    options,
    positionSizing: {
      allowedLoss: Number(allowedLoss.toFixed(2)),
      maxLots,
      maxContracts: Math.floor(maxContracts),
      capitalDeployed: Number(capitalDeployed.toFixed(2)),
      estimatedMargin,
      maxLoss: Number(maxLoss.toFixed(2)),
      expectedProfit: Number(expectedProfit.toFixed(2)),
    },
    warnings: {
      excessiveStop,
      excessiveStopPercentage: Number(excessiveStopPercentage.toFixed(2)),
      capitalExceeded,
    },
  };
}
