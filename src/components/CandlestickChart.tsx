import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AreaChart,
  ArrowUpRight,
  CandlestickChart as CandleIcon,
  Crosshair,
  LineChart,
  Minus,
  Percent,
  Radio,
  RotateCcw,
  Ruler,
  Search,
  SeparatorVertical,
  Square,
  Trash2,
  TrendingUp,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  Candle,
  ChartStyle,
  DrawingTool,
  IndicatorId,
  OrderTicketPayload,
  Stock,
  Timeframe,
} from '../types/market';
import {
  computeBollingerBands,
  computeEMA,
  computeMACD,
  computeRSI,
  computeSMA,
  computeVWAP,
  formatCompactVolume,
  formatINR,
  generateCandles,
} from '../utils/marketDataGenerators';

interface CandlestickChartProps {
  stock: Stock;
  allStocks: Stock[];
  liveSimEnabled: boolean;
  onToggleLiveSim: () => void;
  onSelectStock: (symbol: string) => void;
  onOpenOrder: (payload: OrderTicketPayload) => void;
  expanded?: boolean;
}

interface ChartDrawing {
  id: string;
  tool: Exclude<DrawingTool, 'crosshair'>;
  idx1: number;
  price1: number;
  idx2: number;
  price2: number;
  color: string;
  text?: string;
}

const TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '30m', '1H', '1D', '1W'];

const INDICATORS: { id: IndicatorId; label: string; color: string }[] = [
  { id: 'EMA9', label: 'EMA 9', color: '#22D3EE' },
  { id: 'EMA', label: 'EMA 20', color: '#F59E0B' },
  { id: 'SMA', label: 'SMA 50', color: '#3B82F6' },
  { id: 'BB', label: 'BB (20,2)', color: '#818CF8' },
  { id: 'VWAP', label: 'VWAP', color: '#A78BFA' },
  { id: 'RSI', label: 'RSI 14', color: '#38BDF8' },
  { id: 'MACD', label: 'MACD', color: '#F472B6' },
];

const DRAWING_TOOLS: {
  id: DrawingTool;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'crosshair', label: 'Crosshair / Inspect', icon: Crosshair },
  { id: 'trendline', label: 'Trendline', icon: TrendingUp },
  { id: 'ray', label: 'Extended Ray', icon: ArrowUpRight },
  { id: 'hline', label: 'Horizontal Line (S/R)', icon: Minus },
  { id: 'vline', label: 'Vertical Time Line', icon: SeparatorVertical },
  { id: 'fib', label: 'Fib Retracement', icon: Percent },
  { id: 'rect', label: 'Demand / Supply Zone', icon: Square },
  { id: 'measure', label: 'Price Range Measure', icon: Ruler },
  { id: 'text', label: 'Chart Note / Callout', icon: Type },
];

const DRAWING_COLORS = [
  { id: '#3B82F6', label: 'Electric Blue' },
  { id: '#F59E0B', label: 'Amber Gold' },
  { id: '#00C087', label: 'Bullish Green' },
  { id: '#FF5B6E', label: 'Bearish Red' },
];

export const CandlestickChart: React.FC<CandlestickChartProps> = ({
  stock,
  allStocks,
  liveSimEnabled,
  onToggleLiveSim,
  onSelectStock,
  onOpenOrder,
  expanded = false,
}) => {
  const [timeframe, setTimeframe] = useState<Timeframe>('15m');
  const [chartStyle, setChartStyle] = useState<ChartStyle>('candles');
  const [activeIndicators, setActiveIndicators] = useState<IndicatorId[]>(['EMA', 'VWAP']);
  const [activeTool, setActiveTool] = useState<DrawingTool>('crosshair');
  const [drawingColor, setDrawingColor] = useState<string>('#F59E0B');
  const [noteLabel, setNoteLabel] = useState<string>('Key Level');
  const [drawingsByKey, setDrawingsByKey] = useState<Record<string, ChartDrawing[]>>({});
  const [draftDrawing, setDraftDrawing] = useState<ChartDrawing | null>(null);

  const [visibleCount, setVisibleCount] = useState<number>(64);
  const [panOffset, setPanOffset] = useState<number>(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [hoverYRatio, setHoverYRatio] = useState<number | null>(null);

  const [symbolDropdownOpen, setSymbolDropdownOpen] = useState(false);
  const [symbolSearch, setSymbolSearch] = useState('');

  const svgRef = useRef<SVGSVGElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const drawingKey = `${stock.symbol}-${timeframe}`;
  const drawings = drawingsByKey[drawingKey] ?? [];

  useEffect(() => {
    const closeDropdown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setSymbolDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', closeDropdown);
    return () => document.removeEventListener('mousedown', closeDropdown);
  }, []);

  useEffect(() => {
    setPanOffset(0);
    setHoverIdx(null);
    setDraftDrawing(null);
  }, [stock.symbol, timeframe]);

  // Base historical series anchored when symbol/timeframe changes
  const baseCandles: Candle[] = useMemo(
    () =>
      generateCandles(
        { symbol: stock.symbol, price: stock.price, changePercent: stock.changePercent, volume: stock.volume },
        timeframe,
        120
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stock.symbol, timeframe]
  );

  // Merge live stock.price & volume into the forming last candle so live ticks move cleanly in real time
  const allCandles: Candle[] = useMemo(() => {
    if (baseCandles.length === 0) return baseCandles;
    const copy = baseCandles.slice();
    const last = copy[copy.length - 1];
    copy[copy.length - 1] = {
      ...last,
      close: stock.price,
      high: Number(Math.max(last.high, stock.price).toFixed(2)),
      low: Number(Math.min(last.low, stock.price).toFixed(2)),
    };
    return copy;
  }, [baseCandles, stock.price]);

  const closes = useMemo(() => allCandles.map((c) => c.close), [allCandles]);
  const ema9 = useMemo(() => computeEMA(closes, 9), [closes]);
  const ema20 = useMemo(() => computeEMA(closes, 20), [closes]);
  const sma50 = useMemo(() => computeSMA(closes, 50), [closes]);
  const bb = useMemo(() => computeBollingerBands(closes, 20, 2), [closes]);
  const vwap = useMemo(() => computeVWAP(allCandles), [allCandles]);
  const rsi14 = useMemo(() => computeRSI(closes, 14), [closes]);
  const macdData = useMemo(() => computeMACD(closes), [closes]);

  const endIdx = Math.max(visibleCount, allCandles.length - panOffset);
  const startIdx = Math.max(0, endIdx - visibleCount);
  const visibleCandles = allCandles.slice(startIdx, endIdx);

  const hasRsi = activeIndicators.includes('RSI');
  const hasMacd = activeIndicators.includes('MACD');

  const SVG_W = 920;
  const MAIN_H = expanded ? 390 : 320;
  const SUB_H = 82;
  const SUB_GAP = 10;
  const PAD_L = 12;
  const PAD_R = 68;
  const PAD_T = 16;
  const PAD_B = 24;

  const totalH =
    MAIN_H + (hasRsi ? SUB_H + SUB_GAP : 0) + (hasMacd ? SUB_H + SUB_GAP : 0);
  const plotW = SVG_W - PAD_L - PAD_R;
  const pricePlotH = MAIN_H - PAD_T - PAD_B;

  const { minPrice, maxPrice, maxVol } = useMemo(() => {
    let minP = Infinity;
    let maxP = -Infinity;
    let maxV = 1;
    const includeBB = activeIndicators.includes('BB');
    for (let i = startIdx; i < endIdx; i++) {
      const c = allCandles[i];
      if (!c) continue;
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
      if (includeBB) {
        const up = bb.upper[i];
        const lo = bb.lower[i];
        if (up !== null && up > maxP) maxP = up;
        if (lo !== null && lo < minP) minP = lo;
      }
      if (c.volume > maxV) maxV = c.volume;
    }
    const pad = (maxP - minP || 1) * 0.08;
    return { minPrice: minP - pad, maxPrice: maxP + pad, maxVol: maxV };
  }, [allCandles, startIdx, endIdx, activeIndicators, bb]);

  const priceToY = (p: number) => {
    const ratio = (p - minPrice) / Math.max(0.01, maxPrice - minPrice);
    return PAD_T + pricePlotH - ratio * pricePlotH;
  };

  const yToPrice = (y: number) => {
    const clamped = Math.max(PAD_T, Math.min(PAD_T + pricePlotH, y));
    const ratio = (PAD_T + pricePlotH - clamped) / pricePlotH;
    return Number((minPrice + ratio * (maxPrice - minPrice)).toFixed(2));
  };

  const slotW = plotW / Math.max(1, visibleCandles.length);
  const idxToX = (globalIdx: number) => {
    const localIdx = globalIdx - startIdx;
    return PAD_L + (localIdx + 0.5) * slotW;
  };

  const getCoordsFromMouse = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const xSvg = ((e.clientX - rect.left) / rect.width) * SVG_W;
    const ySvg = ((e.clientY - rect.top) / rect.height) * totalH;

    const localIdx = Math.max(
      0,
      Math.min(visibleCandles.length - 1, Math.floor((xSvg - PAD_L) / slotW))
    );
    const globalIdx = startIdx + localIdx;
    const price = yToPrice(ySvg);
    return { xSvg, ySvg, globalIdx, localIdx, price };
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const coords = getCoordsFromMouse(e);
    if (!coords) return;
    setHoverIdx(coords.globalIdx);
    if (coords.ySvg >= PAD_T && coords.ySvg <= PAD_T + pricePlotH) {
      setHoverYRatio(coords.ySvg);
    } else {
      setHoverYRatio(null);
    }

    if (draftDrawing) {
      setDraftDrawing((prev) =>
        prev
          ? {
              ...prev,
              idx2: coords.globalIdx,
              price2: coords.price,
            }
          : null
      );
    }
  };

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (activeTool === 'crosshair') return;
    const coords = getCoordsFromMouse(e);
    if (!coords) return;

    if (activeTool === 'hline' || activeTool === 'vline' || activeTool === 'text') {
      const singlePointDrawing: ChartDrawing = {
        id: `d-${Date.now()}`,
        tool: activeTool,
        idx1: coords.globalIdx,
        price1: coords.price,
        idx2: coords.globalIdx,
        price2: coords.price,
        color: drawingColor,
        text: activeTool === 'text' ? noteLabel.trim() || 'Key Level' : undefined,
      };
      setDrawingsByKey((prev) => ({
        ...prev,
        [drawingKey]: [...(prev[drawingKey] ?? []), singlePointDrawing],
      }));
      return;
    }

    setDraftDrawing({
      id: `d-${Date.now()}`,
      tool: activeTool,
      idx1: coords.globalIdx,
      price1: coords.price,
      idx2: coords.globalIdx,
      price2: coords.price,
      color: drawingColor,
    });
  };

  const handleMouseUp = () => {
    if (draftDrawing) {
      if (
        draftDrawing.idx1 !== draftDrawing.idx2 ||
        Math.abs(draftDrawing.price1 - draftDrawing.price2) > 0.05
      ) {
        setDrawingsByKey((prev) => ({
          ...prev,
          [drawingKey]: [...(prev[drawingKey] ?? []), draftDrawing],
        }));
      }
      setDraftDrawing(null);
    }
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 8 : -8;
    setVisibleCount((prev) => Math.max(24, Math.min(allCandles.length, prev + delta)));
  };

  const toggleIndicator = (id: IndicatorId) => {
    setActiveIndicators((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const undoDrawing = () => {
    setDrawingsByKey((prev) => {
      const list = prev[drawingKey] ?? [];
      return { ...prev, [drawingKey]: list.slice(0, -1) };
    });
  };

  const clearDrawings = () => {
    setDrawingsByKey((prev) => ({ ...prev, [drawingKey]: [] }));
  };

  const inspectedIdx = hoverIdx ?? allCandles.length - 1;
  const inspectedCandle = allCandles[inspectedIdx] ?? allCandles[allCandles.length - 1];
  const inspectedUp = inspectedCandle.close >= inspectedCandle.open;
  const stockUp = stock.change >= 0;

  const filteredSymbols = allStocks.filter((s) => {
    const q = symbolSearch.trim().toLowerCase();
    if (!q) return true;
    return s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q);
  });

  const buildLinePath = (series: (number | null)[]) => {
    let d = '';
    for (let i = startIdx; i < endIdx; i++) {
      const val = series[i];
      if (val === null || val === undefined) continue;
      const x = idxToX(i);
      const y = priceToY(val);
      d += d === '' ? `M${x.toFixed(1)},${y.toFixed(1)}` : ` L${x.toFixed(1)},${y.toFixed(1)}`;
    }
    return d;
  };

  const buildBollingerBandArea = () => {
    const topPts: string[] = [];
    const botPts: string[] = [];
    for (let i = startIdx; i < endIdx; i++) {
      const u = bb.upper[i];
      const l = bb.lower[i];
      if (u === null || l === null) continue;
      const x = idxToX(i).toFixed(1);
      topPts.push(`${x},${priceToY(u).toFixed(1)}`);
      botPts.unshift(`${x},${priceToY(l).toFixed(1)}`);
    }
    if (topPts.length < 2) return '';
    return `M${topPts.join(' L')} L${botPts.join(' L')} Z`;
  };

  const renderDrawing = (d: ChartDrawing, isDraft = false) => {
    const x1 = idxToX(d.idx1);
    const y1 = priceToY(d.price1);
    const x2 = idxToX(d.idx2);
    const y2 = priceToY(d.price2);

    if (d.tool === 'hline') {
      return (
        <g key={d.id}>
          <line
            x1={PAD_L}
            y1={y1}
            x2={PAD_L + plotW}
            y2={y1}
            stroke={d.color}
            strokeWidth="1.4"
            strokeDasharray="5 3"
          />
          <rect x={PAD_L + plotW + 2} y={y1 - 9} width={60} height={18} rx={3} fill={d.color} />
          <text
            x={PAD_L + plotW + 32}
            y={y1 + 3.5}
            textAnchor="middle"
            className="fill-white text-[10px] font-mono-num font-semibold"
          >
            {d.price1.toFixed(1)}
          </text>
        </g>
      );
    }

    if (d.tool === 'vline') {
      if (d.idx1 < startIdx || d.idx1 >= endIdx) return null;
      return (
        <g key={d.id}>
          <line
            x1={x1}
            y1={PAD_T}
            x2={x1}
            y2={PAD_T + pricePlotH}
            stroke={d.color}
            strokeWidth="1.3"
            strokeDasharray="4 3"
          />
          <rect x={x1 - 22} y={PAD_T + pricePlotH + 2} width={44} height={15} rx={3} fill={d.color} />
          <text
            x={x1}
            y={PAD_T + pricePlotH + 12.5}
            textAnchor="middle"
            className="fill-white text-[9px] font-mono-num font-semibold"
          >
            {allCandles[d.idx1]?.label ?? ''}
          </text>
        </g>
      );
    }

    if (d.tool === 'text') {
      const label = d.text || 'Key Level';
      const boxW = Math.max(66, label.length * 6.5 + 14);
      return (
        <g key={d.id}>
          <circle cx={x1} cy={y1} r="3.5" fill={d.color} />
          <rect
            x={x1 + 6}
            y={y1 - 11}
            width={boxW}
            height={20}
            rx={4}
            fill="#151F32"
            stroke={d.color}
            strokeWidth="1.2"
          />
          <text
            x={x1 + 6 + boxW / 2}
            y={y1 + 2.5}
            textAnchor="middle"
            className="fill-[#F1F5F9] text-[10px] font-semibold"
          >
            {label}
          </text>
        </g>
      );
    }

    if (d.tool === 'trendline') {
      return (
        <g key={d.id} opacity={isDraft ? 0.75 : 1}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={d.color} strokeWidth="1.8" />
          <circle cx={x1} cy={y1} r="3.5" fill={d.color} />
          <circle cx={x2} cy={y2} r="3.5" fill={d.color} />
        </g>
      );
    }

    if (d.tool === 'ray') {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const extX = x1 + (dx / len) * 1200;
      const extY = y1 + (dy / len) * 1200;
      return (
        <g key={d.id} opacity={isDraft ? 0.75 : 1}>
          <line
            x1={x1}
            y1={y1}
            x2={extX}
            y2={extY}
            stroke={d.color}
            strokeWidth="1.6"
            strokeDasharray="6 3"
          />
          <circle cx={x1} cy={y1} r="3.5" fill={d.color} />
          <circle cx={x2} cy={y2} r="3" fill={d.color} />
        </g>
      );
    }

    if (d.tool === 'rect') {
      const rx = Math.min(x1, x2);
      const ry = Math.min(y1, y2);
      const rw = Math.max(4, Math.abs(x2 - x1));
      const rh = Math.max(4, Math.abs(y2 - y1));
      return (
        <rect
          key={d.id}
          x={rx}
          y={ry}
          width={rw}
          height={rh}
          fill={`${d.color}24`}
          stroke={d.color}
          strokeWidth="1.2"
          strokeDasharray={isDraft ? '4 2' : undefined}
        />
      );
    }

    if (d.tool === 'fib') {
      const levels = [0, 0.382, 0.5, 0.618, 1];
      const left = Math.min(x1, x2);
      const right = Math.max(x1, x2, left + 60);
      return (
        <g key={d.id} opacity={isDraft ? 0.8 : 1}>
          {levels.map((lvl) => {
            const p = d.price1 + (d.price2 - d.price1) * lvl;
            const y = priceToY(p);
            return (
              <g key={lvl}>
                <line
                  x1={left}
                  y1={y}
                  x2={right}
                  y2={y}
                  stroke={lvl === 0.618 ? '#F59E0B' : d.color}
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <text
                  x={left + 4}
                  y={y - 3}
                  className="fill-[#94A3B8] text-[9px] font-mono-num"
                >
                  {(lvl * 100).toFixed(1)}% ({p.toFixed(1)})
                </text>
              </g>
            );
          })}
        </g>
      );
    }

    if (d.tool === 'measure') {
      const diff = d.price2 - d.price1;
      const pct = ((diff / Math.max(0.01, d.price1)) * 100).toFixed(2);
      const up = diff >= 0;
      const rx = Math.min(x1, x2);
      const ry = Math.min(y1, y2);
      const rw = Math.max(4, Math.abs(x2 - x1));
      const rh = Math.max(4, Math.abs(y2 - y1));
      const midX = rx + rw / 2;
      return (
        <g key={d.id}>
          <rect
            x={rx}
            y={ry}
            width={rw}
            height={rh}
            fill={up ? 'rgba(0, 192, 135, 0.14)' : 'rgba(255, 91, 110, 0.14)'}
            stroke={up ? '#00C087' : '#FF5B6E'}
            strokeWidth="1.2"
          />
          <rect
            x={midX - 52}
            y={ry - 22}
            width={104}
            height={18}
            rx={4}
            fill={up ? '#00C087' : '#FF5B6E'}
          />
          <text
            x={midX}
            y={ry - 10}
            textAnchor="middle"
            className="fill-white text-[10px] font-mono-num font-semibold"
          >
            {up ? '+' : ''}
            {diff.toFixed(1)} ({up ? '+' : ''}
            {pct}%)
          </text>
        </g>
      );
    }
    return null;
  };

  const priceTicks = 5;
  const rsiTop = MAIN_H + SUB_GAP;
  const macdTop = MAIN_H + SUB_GAP + (hasRsi ? SUB_H + SUB_GAP : 0);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs overflow-hidden flex flex-col">
      {/* Top Bar: Stock Selector + Live Chart Toggle + Price + Timeframes + Buy/Sell */}
      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-[#263449] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div ref={dropdownRef} className="relative">
            <button
              onClick={() => setSymbolDropdownOpen((p) => !p)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#263449] bg-slate-50 dark:bg-[#1C2940] hover:border-[#3B82F6]/60 transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span className="font-bold text-sm text-slate-900 dark:text-[#F1F5F9]">
                {stock.symbol}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-[#151F32] text-slate-600 dark:text-[#94A3B8] font-medium border border-transparent dark:border-[#263449]">
                {stock.exchange}
              </span>
            </button>

            {symbolDropdownOpen && (
              <div className="absolute left-0 mt-1.5 w-64 rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xl z-30 overflow-hidden">
                <div className="p-2 border-b border-slate-100 dark:border-[#263449]">
                  <input
                    type="text"
                    autoFocus
                    value={symbolSearch}
                    onChange={(e) => setSymbolSearch(e.target.value)}
                    placeholder="Switch chart symbol..."
                    className="w-full px-2.5 py-1.5 rounded-md text-xs bg-slate-100 dark:bg-[#1C2940] border border-transparent dark:border-[#263449] text-slate-900 dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>
                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-[#263449]">
                  {filteredSymbols.map((s) => (
                    <button
                      key={s.symbol}
                      onClick={() => {
                        onSelectStock(s.symbol);
                        setSymbolDropdownOpen(false);
                        setSymbolSearch('');
                      }}
                      className="w-full px-3 py-2 text-left flex items-center justify-between hover:bg-slate-50 dark:hover:bg-[#1C2940]"
                    >
                      <div>
                        <div className="text-xs font-semibold text-slate-900 dark:text-[#F1F5F9]">
                          {s.symbol}
                        </div>
                        <div className="text-[10px] text-[#94A3B8] truncate max-w-[130px]">
                          {s.name}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-mono-num font-semibold ${
                          s.change >= 0 ? 'text-[#00C087]' : 'text-[#FF5B6E]'
                        }`}
                      >
                        {formatINR(s.price)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-baseline gap-2 font-mono-num">
            <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-[#F1F5F9]">
              {formatINR(stock.price)}
            </span>
            <span
              className={`text-xs font-semibold ${
                stockUp ? 'text-[#00C087]' : 'text-[#FF5B6E]'
              }`}
            >
              {stockUp ? '+' : ''}
              {stock.change.toFixed(2)} ({stockUp ? '+' : ''}
              {stock.changePercent.toFixed(2)}%)
            </span>
          </div>

          {/* Live Chart Stream Toggle */}
          <button
            onClick={onToggleLiveSim}
            title="Toggle Live Simulated Chart Ticks"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold border transition-colors ${
              liveSimEnabled
                ? 'bg-[#00C087]/15 text-[#00C087] border-[#00C087]/35'
                : 'bg-slate-100 dark:bg-[#1C2940] text-[#94A3B8] border-slate-200 dark:border-[#263449]'
            }`}
          >
            <Radio className="w-3 h-3" />
            <span>{liveSimEnabled ? 'LIVE CHART' : 'STATIC CHART'}</span>
          </button>
        </div>

        {/* Chart Style + Timeframes + Buy/Sell */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449]">
            {(
              [
                { id: 'candles', label: 'Candles', icon: CandleIcon },
                { id: 'line', label: 'Line', icon: LineChart },
                { id: 'area', label: 'Area', icon: AreaChart },
              ] as const
            ).map((st) => {
              const Icon = st.icon;
              return (
                <button
                  key={st.id}
                  onClick={() => setChartStyle(st.id)}
                  title={`${st.label} Chart`}
                  className={`p-1.5 rounded-md transition-colors ${
                    chartStyle === st.id
                      ? 'bg-[#3B82F6] text-white'
                      : 'text-slate-500 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>

          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449]">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2 py-1 rounded-md text-[11px] font-mono-num font-semibold transition-colors ${
                  timeframe === tf
                    ? 'bg-[#3B82F6] text-white shadow-xs'
                    : 'text-slate-600 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() =>
                onOpenOrder({
                  symbol: stock.symbol,
                  name: stock.name,
                  ltp: stock.price,
                  side: 'BUY',
                })
              }
              className="px-3.5 py-1.5 rounded-lg bg-[#00C087] hover:bg-[#00a875] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              BUY
            </button>
            <button
              onClick={() =>
                onOpenOrder({
                  symbol: stock.symbol,
                  name: stock.name,
                  ltp: stock.price,
                  side: 'SELL',
                })
              }
              className="px-3.5 py-1.5 rounded-lg bg-[#FF5B6E] hover:bg-[#e64b5d] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              SELL
            </button>
          </div>
        </div>
      </div>

      {/* Technical Indicators Toolbar */}
      <div className="px-3.5 py-2 border-b border-slate-200 dark:border-[#263449] bg-slate-50/70 dark:bg-[#1C2940]/55 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-[#94A3B8] mr-1 inline-flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-[#3B82F6]" /> Indicators:
          </span>
          {INDICATORS.map((ind) => {
            const active = activeIndicators.includes(ind.id);
            return (
              <button
                key={ind.id}
                onClick={() => toggleIndicator(ind.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                  active
                    ? 'border-[#3B82F6]/50 bg-[#3B82F6]/15 text-slate-900 dark:text-[#F1F5F9]'
                    : 'border-slate-200 dark:border-[#263449] text-slate-500 dark:text-[#94A3B8] hover:border-slate-300 dark:hover:border-[#3B82F6]/40'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: active ? ind.color : '#64748B' }}
                />
                {ind.label}
              </button>
            );
          })}
        </div>

        {/* Drawing Color & Zoom Controls */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1 pr-2 border-r border-slate-200 dark:border-[#263449]">
            <span className="text-[10px] text-[#94A3B8] mr-0.5">Draw:</span>
            {DRAWING_COLORS.map((c) => (
              <button
                key={c.id}
                onClick={() => setDrawingColor(c.id)}
                title={c.label}
                className={`w-3.5 h-3.5 rounded-full transition-transform ${
                  drawingColor === c.id ? 'ring-2 ring-white scale-110' : 'opacity-70 hover:opacity-100'
                }`}
                style={{ backgroundColor: c.id }}
              />
            ))}
          </div>

          {activeTool === 'text' && (
            <input
              type="text"
              value={noteLabel}
              onChange={(e) => setNoteLabel(e.target.value)}
              placeholder="Note text..."
              className="w-24 px-2 py-0.5 rounded text-[11px] bg-white dark:bg-[#151F32] border border-[#263449] text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
            />
          )}

          <div className="flex items-center gap-1">
            <button
              onClick={() => setVisibleCount((p) => Math.max(24, p - 12))}
              title="Zoom In"
              className="p-1.5 rounded-md text-slate-500 dark:text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-slate-200/70 dark:hover:bg-[#1C2940]"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setVisibleCount((p) => Math.min(allCandles.length, p + 12))}
              title="Zoom Out"
              className="p-1.5 rounded-md text-slate-500 dark:text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-slate-200/70 dark:hover:bg-[#1C2940]"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setVisibleCount(64);
                setPanOffset(0);
              }}
              title="Reset Chart View"
              className="p-1.5 rounded-md text-slate-500 dark:text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-slate-200/70 dark:hover:bg-[#1C2940]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Chart Body: Left Drawing Toolbar + SVG Canvas */}
      <div className="flex flex-1 min-h-0">
        {/* Chart Drawing Toolbar */}
        <div className="w-10 sm:w-11 shrink-0 border-r border-slate-200 dark:border-[#263449] bg-slate-50/50 dark:bg-[#151F32] py-2 flex flex-col items-center justify-between gap-2">
          <div className="flex flex-col items-center gap-1">
            {DRAWING_TOOLS.map((tool) => {
              const Icon = tool.icon;
              const active = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  onClick={() => setActiveTool(tool.id)}
                  title={tool.label}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    active
                      ? 'bg-[#3B82F6] text-white shadow-xs'
                      : 'text-slate-500 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-[#F1F5F9] hover:bg-slate-200/60 dark:hover:bg-[#1C2940]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>

          <div className="flex flex-col items-center gap-1 pt-2 border-t border-slate-200 dark:border-[#263449]">
            <button
              onClick={undoDrawing}
              disabled={drawings.length === 0}
              title="Undo Last Drawing"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-[#F1F5F9] hover:bg-slate-200/60 dark:hover:bg-[#1C2940] disabled:opacity-30"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={clearDrawings}
              disabled={drawings.length === 0}
              title="Clear All Drawings"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#FF5B6E]/85 hover:text-[#FF5B6E] hover:bg-[#FF5B6E]/10 disabled:opacity-30"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Chart Area */}
        <div className="relative flex-1 min-w-0 bg-white dark:bg-[#0B1120] select-none">
          {/* OHLCV Readout Bar */}
          <div className="px-3 pt-2 pb-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-num">
            <span className="font-semibold text-slate-700 dark:text-[#F1F5F9]">
              {stock.symbol} • {timeframe}
            </span>
            <span className="text-[#94A3B8]">
              O{' '}
              <span className={inspectedUp ? 'text-[#00C087]' : 'text-[#FF5B6E]'}>
                {inspectedCandle.open.toFixed(2)}
              </span>
            </span>
            <span className="text-[#94A3B8]">
              H{' '}
              <span className={inspectedUp ? 'text-[#00C087]' : 'text-[#FF5B6E]'}>
                {inspectedCandle.high.toFixed(2)}
              </span>
            </span>
            <span className="text-[#94A3B8]">
              L{' '}
              <span className={inspectedUp ? 'text-[#00C087]' : 'text-[#FF5B6E]'}>
                {inspectedCandle.low.toFixed(2)}
              </span>
            </span>
            <span className="text-[#94A3B8]">
              C{' '}
              <span className={inspectedUp ? 'text-[#00C087]' : 'text-[#FF5B6E]'}>
                {inspectedCandle.close.toFixed(2)}
              </span>
            </span>
            <span className="text-[#94A3B8]">
              Vol <span className="text-[#3B82F6]">{formatCompactVolume(inspectedCandle.volume)}</span>
            </span>
            {activeIndicators.includes('EMA9') && ema9[inspectedIdx] !== null && (
              <span className="text-cyan-400">
                EMA9 {(ema9[inspectedIdx] as number).toFixed(2)}
              </span>
            )}
            {activeIndicators.includes('EMA') && ema20[inspectedIdx] !== null && (
              <span className="text-amber-400">
                EMA20 {(ema20[inspectedIdx] as number).toFixed(2)}
              </span>
            )}
            {activeIndicators.includes('SMA') && sma50[inspectedIdx] !== null && (
              <span className="text-[#3B82F6]">
                SMA50 {(sma50[inspectedIdx] as number).toFixed(2)}
              </span>
            )}
            {activeIndicators.includes('BB') && bb.upper[inspectedIdx] !== null && (
              <span className="text-indigo-400">
                BB {(bb.upper[inspectedIdx] as number).toFixed(1)}/{(bb.lower[inspectedIdx] as number).toFixed(1)}
              </span>
            )}
            {activeIndicators.includes('VWAP') && (
              <span className="text-violet-400">
                VWAP {vwap[inspectedIdx].toFixed(2)}
              </span>
            )}
            {activeTool !== 'crosshair' && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#3B82F6]/15 text-[#3B82F6] font-sans">
                {activeTool === 'hline' || activeTool === 'vline' || activeTool === 'text'
                  ? 'Click chart to place'
                  : 'Click & drag to draw'}
              </span>
            )}
          </div>

          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_W} ${totalH}`}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => {
              setHoverIdx(null);
              setHoverYRatio(null);
            }}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onWheel={handleWheel}
            className={`w-full h-auto block ${
              activeTool === 'crosshair' ? 'cursor-crosshair' : 'cursor-cell'
            }`}
          >
            <defs>
              <linearGradient id="mp-area-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal Price Grid + Y-axis labels */}
            {Array.from({ length: priceTicks + 1 }).map((_, idx) => {
              const ratio = idx / priceTicks;
              const y = PAD_T + ratio * pricePlotH;
              const price = maxPrice - ratio * (maxPrice - minPrice);
              return (
                <g key={idx}>
                  <line
                    x1={PAD_L}
                    y1={y}
                    x2={PAD_L + plotW}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-[#1C2940]"
                    strokeWidth="1"
                  />
                  <text
                    x={PAD_L + plotW + 6}
                    y={y + 3.5}
                    className="fill-[#94A3B8] text-[10px] font-mono-num"
                  >
                    {price.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Vertical Time Grid + X-axis labels */}
            {visibleCandles.map((c, i) => {
              const step = Math.max(1, Math.floor(visibleCandles.length / 7));
              if (i % step !== 0) return null;
              const x = idxToX(startIdx + i);
              return (
                <g key={c.time}>
                  <line
                    x1={x}
                    y1={PAD_T}
                    x2={x}
                    y2={MAIN_H - PAD_B}
                    className="stroke-slate-100 dark:stroke-[#151F32]"
                    strokeWidth="1"
                  />
                  <text
                    x={x}
                    y={MAIN_H - 6}
                    textAnchor="middle"
                    className="fill-[#94A3B8] text-[10px] font-mono-num"
                  >
                    {c.label}
                  </text>
                </g>
              );
            })}

            {/* Volume Histogram (bottom 22% of price pane) */}
            {visibleCandles.map((c, i) => {
              const x = idxToX(startIdx + i);
              const volMaxH = pricePlotH * 0.22;
              const h = (c.volume / maxVol) * volMaxH;
              const barW = Math.max(2, slotW * 0.62);
              const up = c.close >= c.open;
              return (
                <rect
                  key={`vol-${c.time}`}
                  x={x - barW / 2}
                  y={PAD_T + pricePlotH - h}
                  width={barW}
                  height={h}
                  fill={up ? 'rgba(0, 192, 135, 0.28)' : 'rgba(255, 91, 110, 0.28)'}
                  rx="1"
                />
              );
            })}

            {/* Bollinger Bands Fill & Lines */}
            {activeIndicators.includes('BB') && (
              <g>
                <path d={buildBollingerBandArea()} fill="rgba(129, 140, 248, 0.08)" />
                <path d={buildLinePath(bb.upper)} fill="none" stroke="#818CF8" strokeWidth="1.1" />
                <path
                  d={buildLinePath(bb.middle)}
                  fill="none"
                  stroke="#818CF8"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <path d={buildLinePath(bb.lower)} fill="none" stroke="#818CF8" strokeWidth="1.1" />
              </g>
            )}

            {/* Price Series by Chart Style */}
            {chartStyle === 'candles' &&
              visibleCandles.map((c, i) => {
                const x = idxToX(startIdx + i);
                const yOpen = priceToY(c.open);
                const yClose = priceToY(c.close);
                const yHigh = priceToY(c.high);
                const yLow = priceToY(c.low);
                const up = c.close >= c.open;
                const color = up ? '#00C087' : '#FF5B6E';
                const bodyW = Math.max(2.5, Math.min(11, slotW * 0.66));
                const bodyY = Math.min(yOpen, yClose);
                const bodyH = Math.max(1.5, Math.abs(yClose - yOpen));

                return (
                  <g key={c.time}>
                    <line x1={x} y1={yHigh} x2={x} y2={yLow} stroke={color} strokeWidth="1.25" />
                    <rect
                      x={x - bodyW / 2}
                      y={bodyY}
                      width={bodyW}
                      height={bodyH}
                      fill={color}
                      rx="1"
                    />
                  </g>
                );
              })}

            {(chartStyle === 'line' || chartStyle === 'area') &&
              (() => {
                const linePts = visibleCandles
                  .map((c, i) => `${idxToX(startIdx + i).toFixed(1)},${priceToY(c.close).toFixed(1)}`)
                  .join(' ');
                const firstX = idxToX(startIdx).toFixed(1);
                const lastX = idxToX(endIdx - 1).toFixed(1);
                const baseY = (PAD_T + pricePlotH).toFixed(1);
                return (
                  <g>
                    {chartStyle === 'area' && (
                      <polygon
                        points={`${firstX},${baseY} ${linePts} ${lastX},${baseY}`}
                        fill="url(#mp-area-grad)"
                      />
                    )}
                    <polyline
                      fill="none"
                      stroke="#3B82F6"
                      strokeWidth="2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={linePts}
                    />
                  </g>
                );
              })()}

            {/* Indicator Overlays */}
            {activeIndicators.includes('SMA') && (
              <path d={buildLinePath(sma50)} fill="none" stroke="#3B82F6" strokeWidth="1.4" />
            )}
            {activeIndicators.includes('EMA') && (
              <path d={buildLinePath(ema20)} fill="none" stroke="#F59E0B" strokeWidth="1.4" />
            )}
            {activeIndicators.includes('EMA9') && (
              <path d={buildLinePath(ema9)} fill="none" stroke="#22D3EE" strokeWidth="1.4" />
            )}
            {activeIndicators.includes('VWAP') && (
              <path
                d={buildLinePath(vwap)}
                fill="none"
                stroke="#A78BFA"
                strokeWidth="1.5"
                strokeDasharray="4 2"
              />
            )}

            {/* Current LTP Dashed Horizontal Marker */}
            {(() => {
              const lastC = allCandles[allCandles.length - 1];
              const yLast = priceToY(lastC.close);
              const pillColor = stockUp ? '#00C087' : '#FF5B6E';
              return (
                <g>
                  <line
                    x1={PAD_L}
                    y1={yLast}
                    x2={PAD_L + plotW}
                    y2={yLast}
                    stroke={pillColor}
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    opacity="0.75"
                  />
                  <rect x={PAD_L + plotW + 2} y={yLast - 9} width={62} height={18} rx={3} fill={pillColor} />
                  <text
                    x={PAD_L + plotW + 33}
                    y={yLast + 3.5}
                    textAnchor="middle"
                    className="fill-white text-[10px] font-mono-num font-bold"
                  >
                    {lastC.close.toFixed(1)}
                  </text>
                </g>
              );
            })()}

            {/* User Drawings */}
            {drawings.map((d) => renderDrawing(d))}
            {draftDrawing && renderDrawing(draftDrawing, true)}

            {/* Crosshair */}
            {hoverIdx !== null && hoverIdx >= startIdx && hoverIdx < endIdx && (
              <g pointerEvents="none">
                <line
                  x1={idxToX(hoverIdx)}
                  y1={PAD_T}
                  x2={idxToX(hoverIdx)}
                  y2={totalH - 4}
                  stroke="#94A3B8"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                  opacity="0.55"
                />
                {hoverYRatio !== null && (
                  <>
                    <line
                      x1={PAD_L}
                      y1={hoverYRatio}
                      x2={PAD_L + plotW}
                      y2={hoverYRatio}
                      stroke="#94A3B8"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      opacity="0.55"
                    />
                    <rect
                      x={PAD_L + plotW + 2}
                      y={hoverYRatio - 9}
                      width={62}
                      height={18}
                      rx={3}
                      fill="#1C2940"
                      stroke="#263449"
                    />
                    <text
                      x={PAD_L + plotW + 33}
                      y={hoverYRatio + 3.5}
                      textAnchor="middle"
                      className="fill-[#F1F5F9] text-[10px] font-mono-num"
                    >
                      {yToPrice(hoverYRatio).toFixed(1)}
                    </text>
                  </>
                )}
              </g>
            )}

            {/* RSI Sub-Pane */}
            {hasRsi && (
              <g>
                <line
                  x1={PAD_L}
                  y1={rsiTop}
                  x2={PAD_L + plotW}
                  y2={rsiTop}
                  className="stroke-slate-200 dark:stroke-[#263449]"
                />
                <text x={PAD_L + 4} y={rsiTop + 13} className="fill-sky-400 text-[10px] font-mono-num font-semibold">
                  RSI (14):{' '}
                  {rsi14[inspectedIdx] !== null ? (rsi14[inspectedIdx] as number).toFixed(1) : '--'}
                </text>
                {[70, 30].map((lvl) => {
                  const y = rsiTop + SUB_H - (lvl / 100) * (SUB_H - 16) - 4;
                  return (
                    <g key={lvl}>
                      <line
                        x1={PAD_L}
                        y1={y}
                        x2={PAD_L + plotW}
                        y2={y}
                        stroke="#263449"
                        strokeDasharray="3 3"
                      />
                      <text x={PAD_L + plotW + 6} y={y + 3} className="fill-[#94A3B8] text-[9px] font-mono-num">
                        {lvl}
                      </text>
                    </g>
                  );
                })}
                <path
                  d={(() => {
                    let p = '';
                    for (let i = startIdx; i < endIdx; i++) {
                      const v = rsi14[i];
                      if (v === null || v === undefined) continue;
                      const x = idxToX(i);
                      const y = rsiTop + SUB_H - (v / 100) * (SUB_H - 16) - 4;
                      p += p === '' ? `M${x.toFixed(1)},${y.toFixed(1)}` : ` L${x.toFixed(1)},${y.toFixed(1)}`;
                    }
                    return p;
                  })()}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="1.4"
                />
              </g>
            )}

            {/* MACD Sub-Pane */}
            {hasMacd && (
              <g>
                <line
                  x1={PAD_L}
                  y1={macdTop}
                  x2={PAD_L + plotW}
                  y2={macdTop}
                  className="stroke-slate-200 dark:stroke-[#263449]"
                />
                <text x={PAD_L + 4} y={macdTop + 13} className="fill-pink-400 text-[10px] font-mono-num font-semibold">
                  MACD (12, 26, 9):{' '}
                  {macdData.macdLine[inspectedIdx] !== null
                    ? (macdData.macdLine[inspectedIdx] as number).toFixed(2)
                    : '--'}
                </text>
                {(() => {
                  let maxAbs = 1;
                  for (let i = startIdx; i < endIdx; i++) {
                    const m = Math.abs(macdData.macdLine[i] ?? 0);
                    const s = Math.abs(macdData.signalLine[i] ?? 0);
                    const h = Math.abs(macdData.histogram[i] ?? 0);
                    maxAbs = Math.max(maxAbs, m, s, h);
                  }
                  const zeroY = macdTop + SUB_H / 2 + 6;
                  const halfH = SUB_H * 0.34;
                  const mapY = (v: number) => zeroY - (v / maxAbs) * halfH;

                  let macdPath = '';
                  let sigPath = '';
                  for (let i = startIdx; i < endIdx; i++) {
                    const x = idxToX(i);
                    const mv = macdData.macdLine[i];
                    const sv = macdData.signalLine[i];
                    if (mv !== null && mv !== undefined) {
                      macdPath +=
                        macdPath === ''
                          ? `M${x.toFixed(1)},${mapY(mv).toFixed(1)}`
                          : ` L${x.toFixed(1)},${mapY(mv).toFixed(1)}`;
                    }
                    if (sv !== null && sv !== undefined) {
                      sigPath +=
                        sigPath === ''
                          ? `M${x.toFixed(1)},${mapY(sv).toFixed(1)}`
                          : ` L${x.toFixed(1)},${mapY(sv).toFixed(1)}`;
                    }
                  }

                  return (
                    <>
                      <line
                        x1={PAD_L}
                        y1={zeroY}
                        x2={PAD_L + plotW}
                        y2={zeroY}
                        stroke="#263449"
                        strokeDasharray="2 2"
                      />
                      {visibleCandles.map((c, idx) => {
                        const hv = macdData.histogram[startIdx + idx];
                        if (hv === null || hv === undefined) return null;
                        const x = idxToX(startIdx + idx);
                        const y = mapY(hv);
                        const barW = Math.max(2, slotW * 0.55);
                        return (
                          <rect
                            key={`mh-${c.time}`}
                            x={x - barW / 2}
                            y={Math.min(y, zeroY)}
                            width={barW}
                            height={Math.max(1, Math.abs(y - zeroY))}
                            fill={hv >= 0 ? 'rgba(0,192,135,0.5)' : 'rgba(255,91,110,0.5)'}
                          />
                        );
                      })}
                      <path d={macdPath} fill="none" stroke="#F472B6" strokeWidth="1.3" />
                      <path d={sigPath} fill="none" stroke="#F59E0B" strokeWidth="1.2" />
                    </>
                  );
                })()}
              </g>
            )}
          </svg>

          {/* Bottom Timeline Pan Slider */}
          <div className="px-3.5 py-2 border-t border-slate-100 dark:border-[#263449] flex items-center justify-between gap-3 text-[11px] text-[#94A3B8]">
            <span className="hidden sm:inline">Scroll wheel to zoom • Drag slider to pan history</span>
            <div className="flex items-center gap-2 flex-1 sm:max-w-xs justify-end">
              <span className="text-[10px]">History</span>
              <input
                type="range"
                min={0}
                max={Math.max(0, allCandles.length - visibleCount)}
                value={Math.max(0, allCandles.length - visibleCount) - panOffset}
                onChange={(e) => {
                  const maxPan = Math.max(0, allCandles.length - visibleCount);
                  setPanOffset(maxPan - Number(e.target.value));
                }}
                className="w-28 accent-[#3B82F6] cursor-pointer"
              />
              <span className="text-[10px] text-[#00C087] font-semibold">Latest</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
