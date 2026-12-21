import type { Candle, OptionStrikeRow, Stock, Timeframe } from '../types/market';

export function formatINR(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatIndianNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatCompactVolume(vol: number): string {
  if (vol >= 1e7) return `${(vol / 1e7).toFixed(2)} Cr`;
  if (vol >= 1e5) return `${(vol / 1e5).toFixed(2)} L`;
  if (vol >= 1e3) return `${(vol / 1e3).toFixed(1)} K`;
  return `${vol}`;
}

export function formatMarketCap(cr: number): string {
  if (cr >= 100000) {
    return `₹${(cr / 100000).toFixed(2)} Lakh Cr`;
  }
  return `₹${new Intl.NumberFormat('en-IN').format(Math.round(cr))} Cr`;
}

// Deterministic seeded pseudo-random generator
function createRng(seedStr: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TIMEFRAME_STEP_SECONDS: Record<Timeframe, number> = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '30m': 1800,
  '1H': 3600,
  '1D': 86400,
  '1W': 604800,
};

const TIMEFRAME_VOLATILITY: Record<Timeframe, number> = {
  '1m': 0.0014,
  '5m': 0.0024,
  '15m': 0.0038,
  '30m': 0.0052,
  '1H': 0.0075,
  '1D': 0.0155,
  '1W': 0.032,
};

function formatCandleLabel(ts: number, tf: Timeframe): string {
  const d = new Date(ts * 1000);
  if (tf === '1D' || tf === '1W') {
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  }
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function generateCandles(
  stock: Pick<Stock, 'symbol' | 'price' | 'changePercent' | 'volume'>,
  timeframe: Timeframe,
  count = 96
): Candle[] {
  const rng = createRng(`${stock.symbol}-${timeframe}`);
  const step = TIMEFRAME_STEP_SECONDS[timeframe];
  const volScale = TIMEFRAME_VOLATILITY[timeframe];
  const nowSec = Math.floor(new Date('2026-12-18T11:42:00+05:30').getTime() / 1000);

  // Walk backwards from current price so the last candle ends cleanly at stock.price
  const closes: number[] = new Array(count);
  closes[count - 1] = stock.price;
  const bias = stock.changePercent >= 0 ? 0.0004 : -0.0004;

  for (let i = count - 2; i >= 0; i--) {
    const wave = Math.sin(i * 0.23) * volScale * 0.35;
    const shock = (rng() - 0.5) * volScale * 2.1;
    const pct = bias + wave + shock;
    closes[i] = Math.max(10, closes[i + 1] / (1 + pct));
  }

  const baseAvgVol = Math.max(15000, Math.round(stock.volume / 35));
  const candles: Candle[] = [];

  for (let i = 0; i < count; i++) {
    const time = nowSec - (count - 1 - i) * step;
    const open = i === 0 ? closes[0] * (1 + (rng() - 0.5) * volScale) : closes[i - 1];
    const close = closes[i];
    const bodyMax = Math.max(open, close);
    const bodyMin = Math.min(open, close);
    const wickUp = bodyMax * (rng() * volScale * 0.85);
    const wickDown = bodyMin * (rng() * volScale * 0.85);
    const high = Number((bodyMax + wickUp).toFixed(2));
    const low = Number(Math.max(1, bodyMin - wickDown).toFixed(2));
    const moveStrength = Math.abs(close - open) / Math.max(1, open);
    const volume = Math.round(
      baseAvgVol * (0.45 + rng() * 1.1 + (moveStrength / volScale) * 0.8)
    );

    candles.push({
      time,
      label: formatCandleLabel(time, timeframe),
      open: Number(open.toFixed(2)),
      high,
      low,
      close: Number(close.toFixed(2)),
      volume,
    });
  }

  return candles;
}

export function computeEMA(values: number[], period: number): (number | null)[] {
  const k = 2 / (period + 1);
  const out: (number | null)[] = [];
  let ema: number | null = null;

  for (let i = 0; i < values.length; i++) {
    if (i < period - 1) {
      out.push(null);
    } else if (i === period - 1) {
      const sum = values.slice(0, period).reduce((a, b) => a + b, 0);
      ema = sum / period;
      out.push(ema);
    } else {
      ema = values[i] * k + (ema as number) * (1 - k);
      out.push(ema);
    }
  }
  return out;
}

export function computeSMA(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = [];
  for (let i = 0; i < values.length; i++) {
    if (i < period - 1) {
      out.push(null);
      continue;
    }
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) {
      sum += values[j];
    }
    out.push(sum / period);
  }
  return out;
}

export function computeVWAP(candles: Candle[]): number[] {
  let cumPV = 0;
  let cumVol = 0;
  return candles.map((c) => {
    const typical = (c.high + c.low + c.close) / 3;
    cumPV += typical * c.volume;
    cumVol += c.volume;
    return cumVol > 0 ? cumPV / cumVol : c.close;
  });
}

export function computeRSI(values: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length <= period) return out;

  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = values[i] - values[i - 1];
    if (diff >= 0) avgGain += diff;
    else avgLoss -= diff;
  }
  avgGain /= period;
  avgLoss /= period;

  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period + 1; i < values.length; i++) {
    const diff = values[i] - values[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

export function computeMACD(values: number[]) {
  const ema12 = computeEMA(values, 12);
  const ema26 = computeEMA(values, 26);
  const macdLine: (number | null)[] = values.map((_, i) =>
    ema12[i] !== null && ema26[i] !== null ? (ema12[i] as number) - (ema26[i] as number) : null
  );

  // Signal line (9-period EMA on valid MACD values)
  const validStart = macdLine.findIndex((v) => v !== null);
  const signalLine: (number | null)[] = new Array(values.length).fill(null);
  const histogram: (number | null)[] = new Array(values.length).fill(null);

  if (validStart !== -1) {
    const slice = macdLine.slice(validStart) as number[];
    const sig = computeEMA(slice, 9);
    for (let i = 0; i < sig.length; i++) {
      const idx = validStart + i;
      signalLine[idx] = sig[i];
      if (sig[i] !== null && macdLine[idx] !== null) {
        histogram[idx] = (macdLine[idx] as number) - (sig[i] as number);
      }
    }
  }

  return { macdLine, signalLine, histogram };
}

export function computeBollingerBands(values: number[], period = 20, mult = 2) {
  const middle = computeSMA(values, period);
  const upper: (number | null)[] = new Array(values.length).fill(null);
  const lower: (number | null)[] = new Array(values.length).fill(null);

  for (let i = period - 1; i < values.length; i++) {
    const mean = middle[i];
    if (mean === null) continue;
    let sumSq = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = values[j] - mean;
      sumSq += diff * diff;
    }
    const std = Math.sqrt(sumSq / period);
    upper[i] = mean + mult * std;
    lower[i] = mean - mult * std;
  }

  return { upper, middle, lower };
}

export function generateOptionsChain(
  underlying: 'NIFTY' | 'BANKNIFTY',
  expiry: string
): { spot: number; atmStrike: number; rows: OptionStrikeRow[]; pcr: number; maxPain: number } {
  const spot = underlying === 'NIFTY' ? 24842.65 : 52684.2;
  const step = underlying === 'NIFTY' ? 50 : 100;
  const atmStrike = Math.round(spot / step) * step;
  const rng = createRng(`${underlying}-${expiry}`);

  const expiryMultiplier = expiry.includes('24 DEC')
    ? 1
    : expiry.includes('31 DEC')
      ? 1.38
      : 1.85;

  const rows: OptionStrikeRow[] = [];
  let totalCallOI = 0;
  let totalPutOI = 0;

  for (let offset = -9; offset <= 9; offset++) {
    const strike = atmStrike + offset * step;
    const dist = spot - strike; // positive when strike < spot (Call ITM)
    const absNorm = Math.abs(dist) / (underlying === 'NIFTY' ? 180 : 420);
    const timeValue =
      (underlying === 'NIFTY' ? 115 : 275) * Math.exp(-absNorm * 1.15) * expiryMultiplier;

    const callIntrinsic = Math.max(0, spot - strike);
    const putIntrinsic = Math.max(0, strike - spot);

    const callLtp = Number(Math.max(1.85, callIntrinsic + timeValue + (rng() - 0.5) * 6).toFixed(2));
    const putLtp = Number(Math.max(1.65, putIntrinsic + timeValue + (rng() - 0.5) * 6).toFixed(2));

    // Realistic OI skew: higher Call OI at round numbers above spot, higher Put OI at round numbers below spot
    const roundBonus = strike % (step * 2) === 0 ? 1.45 : 1;
    const callOiBase =
      offset >= 0
        ? (32 + (9 - Math.abs(offset)) * 5.2 + rng() * 24) * roundBonus
        : (8 + rng() * 14) * roundBonus;
    const putOiBase =
      offset <= 0
        ? (36 + (9 - Math.abs(offset)) * 5.4 + rng() * 26) * roundBonus
        : (9 + rng() * 15) * roundBonus;

    const callOi = Math.round(callOiBase * 100000);
    const putOi = Math.round(putOiBase * 100000);
    totalCallOI += callOi;
    totalPutOI += putOi;

    const baseIV = underlying === 'NIFTY' ? 13.4 : 15.8;
    const skew = Math.abs(offset) * 0.42;

    rows.push({
      strike,
      call: {
        oi: callOi,
        oiChange: Math.round((rng() - 0.32) * callOi * 0.24),
        volume: Math.round(callOi * (1.8 + rng() * 2.9)),
        iv: Number((baseIV + skew + (offset < 0 ? 0.6 : 0) + rng() * 0.6).toFixed(2)),
        ltp: callLtp,
        ltpChange: Number(((rng() - 0.36) * 28).toFixed(2)),
      },
      put: {
        oi: putOi,
        oiChange: Math.round((rng() - 0.34) * putOi * 0.24),
        volume: Math.round(putOi * (1.7 + rng() * 2.8)),
        iv: Number((baseIV + skew + (offset > 0 ? 0.8 : 0) + rng() * 0.6).toFixed(2)),
        ltp: putLtp,
        ltpChange: Number(((rng() - 0.54) * 26).toFixed(2)),
      },
    });
  }

  return {
    spot,
    atmStrike,
    rows,
    pcr: Number((totalPutOI / Math.max(1, totalCallOI)).toFixed(2)),
    maxPain: atmStrike,
  };
}
