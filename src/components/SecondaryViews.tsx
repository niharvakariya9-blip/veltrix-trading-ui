import React, { useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Briefcase,
  Globe2,
  Moon,
  Plus,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sun,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  HoldingItem,
  JournalEntry,
  MarketIndex,
  PositionItem,
  SectorPerformance,
  SimulatedOrder,
  Stock,
} from '../types/market';
import { formatIndianNumber, formatINR } from '../utils/marketDataGenerators';

/* ==================== MARKET OVERVIEW VIEW ==================== */
interface MarketOverviewViewProps {
  indices: MarketIndex[];
  sectors: SectorPerformance[];
  stocks: Stock[];
  marketBreadth: {
    advances: number;
    declines: number;
    unchanged: number;
    indiaVix: number;
    indiaVixChange: number;
    fiiNetCr: number;
    diiNetCr: number;
    pcrNifty: number;
  };
  onSelectStock: (symbol: string) => void;
}

export const MarketOverviewView: React.FC<MarketOverviewViewProps> = ({
  indices,
  sectors,
  stocks,
  marketBreadth,
  onSelectStock,
}) => {
  const globalCues = [
    { name: 'GIFT NIFTY', value: '24,918.50', change: '+0.42%', up: true },
    { name: 'S&P 500', value: '6,042.15', change: '+0.31%', up: true },
    { name: 'NASDAQ 100', value: '21,614.80', change: '+0.64%', up: true },
    { name: 'NIKKEI 225', value: '39,284.10', change: '-0.18%', up: false },
    { name: 'BRENT CRUDE', value: '$73.40', change: '-0.85%', up: false },
    { name: 'USD / INR', value: '84.88', change: '+0.04%', up: false },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Globe2 className="w-5 h-5 text-[#3B82F6]" />
          <h1 className="text-base font-bold text-slate-900 dark:text-[#F1F5F9]">
            Indian & Global Market Overview
          </h1>
        </div>
        <span className="text-[11px] text-[#94A3B8]">Simulated Breadth & Sector Heatmap</span>
      </div>

      {/* Global Cues Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {globalCues.map((c) => (
          <div
            key={c.name}
            className="p-3 rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs"
          >
            <div className="text-[10px] font-semibold text-[#94A3B8]">{c.name}</div>
            <div className="text-sm font-bold font-mono-num text-slate-900 dark:text-[#F1F5F9] mt-1">
              {c.value}
            </div>
            <div
              className={`text-[11px] font-mono-num font-semibold mt-0.5 ${
                c.up ? 'text-[#00C087]' : 'text-[#FF5B6E]'
              }`}
            >
              {c.change}
            </div>
          </div>
        ))}
      </div>

      {/* Sectoral Indices Performance Grid */}
      <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs p-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] mb-3">
          NSE Sectoral Performance Heatmap
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {sectors.map((sec) => {
            const up = sec.changePercent >= 0;
            const total = sec.advances + sec.declines;
            const advPct = Math.round((sec.advances / Math.max(1, total)) * 100);
            return (
              <div
                key={sec.name}
                onClick={() => {
                  const found = stocks.find((s) => s.symbol === sec.topStock);
                  if (found) onSelectStock(found.symbol);
                }}
                className={`p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  up
                    ? 'border-[#00C087]/25 bg-[#00C087]/[0.06] hover:bg-[#00C087]/12'
                    : 'border-[#FF5B6E]/25 bg-[#FF5B6E]/[0.06] hover:bg-[#FF5B6E]/12'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-[#F1F5F9]">
                    {sec.name}
                  </span>
                  <span
                    className={`text-xs font-mono-num font-bold ${
                      up ? 'text-[#00C087]' : 'text-[#FF5B6E]'
                    }`}
                  >
                    {up ? '+' : ''}
                    {sec.changePercent.toFixed(2)}%
                  </span>
                </div>
                <div className="text-sm font-mono-num font-semibold text-slate-700 dark:text-[#F1F5F9] mt-1">
                  {formatIndianNumber(sec.indexValue)}
                </div>
                <div className="mt-2.5 h-1.5 rounded-full bg-[#FF5B6E]/25 overflow-hidden">
                  <div className="h-full bg-[#00C087]" style={{ width: `${advPct}%` }} />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#94A3B8]">
                  <span>
                    {sec.advances} Adv / {sec.declines} Dec
                  </span>
                  <span className="text-[#3B82F6] font-semibold">Top: {sec.topStock}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Benchmark Summary & Institutional Flows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
            Benchmark Indices Snapshot
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-[#263449]">
            {indices.map((idx) => {
              const up = idx.change >= 0;
              return (
                <div key={idx.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-[#F1F5F9]">{idx.name}</div>
                    <div className="text-[10px] text-[#94A3B8] font-mono-num">
                      Open {formatIndianNumber(idx.open)} • Prev Close{' '}
                      {formatIndianNumber(idx.prevClose)}
                    </div>
                  </div>
                  <div className="text-right font-mono-num">
                    <div className="font-bold text-slate-900 dark:text-[#F1F5F9]">
                      {formatIndianNumber(idx.price)}
                    </div>
                    <div className={up ? 'text-[#00C087]' : 'text-[#FF5B6E]'}>
                      {up ? '+' : ''}
                      {idx.change.toFixed(2)} ({up ? '+' : ''}
                      {idx.changePercent.toFixed(2)}%)
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs p-4 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
            Institutional Activity & Volatility (Dummy)
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-[#00C087]/10 border border-[#00C087]/25">
              <div className="text-[11px] text-slate-500 dark:text-[#94A3B8]">FII Net Cash</div>
              <div className="text-lg font-mono-num font-bold text-[#00C087] mt-1">
                +₹{formatIndianNumber(marketBreadth.fiiNetCr, 1)} Cr
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#3B82F6]/10 border border-[#3B82F6]/25">
              <div className="text-[11px] text-slate-500 dark:text-[#94A3B8]">DII Net Cash</div>
              <div className="text-lg font-mono-num font-bold text-[#3B82F6] mt-1">
                +₹{formatIndianNumber(marketBreadth.diiNetCr, 1)} Cr
              </div>
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449] flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-[#94A3B8]">NSE Advance / Decline Ratio</span>
            <span className="font-mono-num font-bold text-slate-900 dark:text-[#F1F5F9]">
              {(marketBreadth.advances / Math.max(1, marketBreadth.declines)).toFixed(2)} (
              {marketBreadth.advances} : {marketBreadth.declines})
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== PORTFOLIO VIEW ==================== */
interface PortfolioViewProps {
  holdings: HoldingItem[];
  positions: PositionItem[];
  simulatedOrders: SimulatedOrder[];
  stocks: Stock[];
  demoFunds: number;
  onResetPortfolio: () => void;
  onFillOrder: (orderId: string) => void;
  onCancelOrder: (orderId: string) => void;
  onSquareOffPosition: (posId: string) => void;
  onSelectStock: (symbol: string) => void;
}

export const PortfolioView: React.FC<PortfolioViewProps> = ({
  holdings,
  positions,
  simulatedOrders,
  stocks,
  demoFunds,
  onResetPortfolio,
  onFillOrder,
  onCancelOrder,
  onSquareOffPosition,
  onSelectStock,
}) => {
  const liveHoldings = holdings.map((h) => {
    const match = stocks.find((s) => s.symbol === h.symbol);
    return { ...h, ltp: match ? match.price : h.ltp };
  });

  const livePositions = positions.map((p) => {
    const match = stocks.find((s) => s.symbol === p.instrument);
    return { ...p, ltp: match ? match.price : p.ltp };
  });

  const totalInvested = liveHoldings.reduce((acc, h) => acc + h.avgPrice * h.qty, 0);
  const currentValue = liveHoldings.reduce((acc, h) => acc + h.ltp * h.qty, 0);
  const totalPnl = currentValue - totalInvested;
  const totalPnlPct = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;

  const positionsPnl = livePositions.reduce((acc, p) => {
    const diff = p.side === 'BUY' ? p.ltp - p.avgPrice : p.avgPrice - p.ltp;
    return acc + diff * p.qty;
  }, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-[#3B82F6]" />
          <h1 className="text-base font-bold text-slate-900 dark:text-[#F1F5F9]">
            Portfolio &amp; Demo Account
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] px-2.5 py-1 rounded bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/25 font-semibold font-mono-num">
            Dummy Capital • {formatINR(demoFunds)}
          </span>
          <button
            onClick={onResetPortfolio}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#263449] bg-[#1C2940] hover:border-[#3B82F6] text-[11px] font-semibold text-[#F1F5F9] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3 text-[#3B82F6]" />
            Reset to ₹1,00,000
          </button>
        </div>
      </div>

      {/* Portfolio KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs">
          <div className="text-[11px] text-[#94A3B8]">Available Dummy Funds</div>
          <div className="text-lg font-mono-num font-bold text-[#3B82F6] mt-1">
            {formatINR(demoFunds)}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs">
          <div className="text-[11px] text-[#94A3B8]">Invested Equity Value</div>
          <div className="text-lg font-mono-num font-bold text-slate-900 dark:text-[#F1F5F9] mt-1">
            {formatINR(totalInvested)}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs">
          <div className="text-[11px] text-[#94A3B8]">Unrealized Holdings P&amp;L</div>
          <div
            className={`text-lg font-mono-num font-bold mt-1 ${
              totalPnl > 0 ? 'text-[#00C087]' : totalPnl < 0 ? 'text-[#FF5B6E]' : 'text-[#94A3B8]'
            }`}
          >
            {totalPnl >= 0 ? '+' : ''}
            {formatINR(totalPnl)} ({totalPnlPct >= 0 ? '+' : ''}
            {totalPnlPct.toFixed(2)}%)
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs">
          <div className="text-[11px] text-[#94A3B8]">Intraday Positions MTM</div>
          <div
            className={`text-lg font-mono-num font-bold mt-1 ${
              positionsPnl > 0
                ? 'text-[#00C087]'
                : positionsPnl < 0
                  ? 'text-[#FF5B6E]'
                  : 'text-[#94A3B8]'
            }`}
          >
            {positionsPnl >= 0 ? '+' : ''}
            {formatINR(positionsPnl)}
          </div>
        </div>
      </div>

      {/* Holdings Table */}
      <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-[#263449] font-bold text-xs sm:text-sm text-slate-900 dark:text-[#F1F5F9]">
          Equity Holdings ({liveHoldings.length})
        </div>
        {liveHoldings.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#94A3B8]">
            Portfolio reset complete — 0 active holdings. Available Dummy Funds:{' '}
            <span className="font-mono-num font-semibold text-[#F1F5F9]">
              {formatINR(demoFunds)}
            </span>
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-[#263449] text-[10px] uppercase text-[#94A3B8]">
                <th className="py-2.5 px-4">Instrument</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-3 text-right">Avg. Cost</th>
                <th className="py-2.5 px-3 text-right">LTP</th>
                <th className="py-2.5 px-3 text-right">Cur. Value</th>
                <th className="py-2.5 px-4 text-right">Net P&amp;L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#263449] font-mono-num">
              {liveHoldings.map((h) => {
                const pnl = (h.ltp - h.avgPrice) * h.qty;
                const pnlPct = ((h.ltp - h.avgPrice) / h.avgPrice) * 100;
                const up = pnl >= 0;
                return (
                  <tr
                    key={h.symbol}
                    onClick={() => onSelectStock(h.symbol)}
                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-[#1C2940]/65"
                  >
                    <td className="py-2.5 px-4 font-sans">
                      <div className="font-bold text-slate-900 dark:text-[#F1F5F9]">{h.symbol}</div>
                      <div className="text-[10px] text-[#94A3B8]">{h.sector}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right">{h.qty}</td>
                    <td className="py-2.5 px-3 text-right">{formatINR(h.avgPrice)}</td>
                    <td className="py-2.5 px-3 text-right font-semibold">{formatINR(h.ltp)}</td>
                    <td className="py-2.5 px-3 text-right">{formatINR(h.ltp * h.qty)}</td>
                    <td
                      className={`py-2.5 px-4 text-right font-semibold ${
                        up ? 'text-[#00C087]' : 'text-[#FF5B6E]'
                      }`}
                    >
                      {up ? '+' : ''}
                      {formatINR(pnl)} ({up ? '+' : ''}
                      {pnlPct.toFixed(2)}%)
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        )}
      </div>

      {/* Positions & Session Simulated Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-[#263449] font-bold text-xs sm:text-sm text-slate-900 dark:text-[#F1F5F9]">
            Open Positions ({livePositions.length})
          </div>
          {livePositions.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#94A3B8]">
              No open intraday or F&amp;O positions.
            </div>
          ) : (
          <div className="divide-y divide-slate-100 dark:divide-[#263449]">
            {livePositions.map((p) => {
              const diff = p.side === 'BUY' ? p.ltp - p.avgPrice : p.avgPrice - p.ltp;
              const pnl = diff * p.qty;
              const up = pnl >= 0;
              return (
                <div key={p.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          p.side === 'BUY'
                            ? 'bg-[#00C087]/15 text-[#00C087]'
                            : 'bg-[#FF5B6E]/15 text-[#FF5B6E]'
                        }`}
                      >
                        {p.side}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-[#F1F5F9]">
                        {p.instrument}
                      </span>
                      <span className="text-[10px] text-[#94A3B8]">{p.product}</span>
                    </div>
                    <div className="text-[11px] font-mono-num text-[#94A3B8] mt-1">
                      Qty {p.qty} • Avg {formatINR(p.avgPrice)} • LTP {formatINR(p.ltp)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`font-mono-num font-bold ${
                        up ? 'text-[#00C087]' : 'text-[#FF5B6E]'
                      }`}
                    >
                      {up ? '+' : ''}
                      {formatINR(pnl)}
                    </div>
                    <button
                      onClick={() => onSquareOffPosition(p.id)}
                      className="px-2 py-1 rounded-md border border-[#263449] bg-[#1C2940] hover:border-[#FF5B6E] text-[10px] font-semibold text-[#F1F5F9]"
                    >
                      Exit
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-[#263449] font-bold text-xs sm:text-sm text-slate-900 dark:text-[#F1F5F9]">
            Demo Order Book ({simulatedOrders.length})
          </div>
          {simulatedOrders.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#94A3B8]">
              No orders logged yet. Use Buy/Sell buttons to place Market, Limit, or SL demo orders.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#263449] max-h-60 overflow-y-auto">
              {simulatedOrders.map((o) => (
                <div key={o.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          o.side === 'BUY'
                            ? 'bg-[#00C087]/15 text-[#00C087]'
                            : 'bg-[#FF5B6E]/15 text-[#FF5B6E]'
                        }`}
                      >
                        {o.side}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-[#F1F5F9]">{o.symbol}</span>
                      <span className="text-[10px] text-[#94A3B8]">
                        {o.product} • {o.orderType}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono-num text-[#94A3B8] mt-0.5">
                      {o.id} • {o.timestamp}
                      {o.triggerPrice ? ` • Trig ${formatINR(o.triggerPrice)}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right font-mono-num">
                      <div className="font-semibold text-slate-900 dark:text-[#F1F5F9]">
                        {o.qty} @ {formatINR(o.price)}
                      </div>
                      <div
                        className={`text-[10px] font-bold ${
                          o.status === 'EXECUTED'
                            ? 'text-[#00C087]'
                            : o.status === 'OPEN'
                              ? 'text-[#3B82F6]'
                              : 'text-[#94A3B8]'
                        }`}
                      >
                        {o.status}
                      </div>
                    </div>
                    {o.status === 'OPEN' && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onFillOrder(o.id)}
                          className="px-2 py-1 rounded bg-[#00C087]/15 text-[#00C087] text-[10px] font-bold hover:bg-[#00C087]/25"
                        >
                          Fill
                        </button>
                        <button
                          onClick={() => onCancelOrder(o.id)}
                          className="px-2 py-1 rounded bg-[#FF5B6E]/15 text-[#FF5B6E] text-[10px] font-bold hover:bg-[#FF5B6E]/25"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ==================== TRADING JOURNAL VIEW ==================== */
interface TradingJournalViewProps {
  entries: JournalEntry[];
  onAddEntry: (entry: JournalEntry) => void;
}

export const TradingJournalView: React.FC<TradingJournalViewProps> = ({
  entries,
  onAddEntry,
}) => {
  const [symbol, setSymbol] = useState('RELIANCE');
  const [setup, setSetup] = useState('VWAP Breakout');
  const [side, setSide] = useState<'LONG' | 'SHORT'>('LONG');
  const [pnl, setPnl] = useState('2450');
  const [notes, setNotes] = useState('');

  const netPnl = entries.reduce((acc, e) => acc + e.pnl, 0);
  const wins = entries.filter((e) => e.pnl > 0).length;
  const winRate = entries.length > 0 ? Math.round((wins / entries.length) * 100) : 0;
  const avgR =
    entries.length > 0
      ? entries.reduce((acc, e) => acc + e.rMultiple, 0) / entries.length
      : 0;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPnl = Number(pnl) || 0;
    onAddEntry({
      id: `j-${Date.now()}`,
      date: '2026-12-18 11:42',
      symbol: symbol.toUpperCase() || 'NIFTY',
      setup: setup || 'Price Action',
      side,
      entry: 1280,
      exit: 1295,
      qty: 50,
      pnl: numericPnl,
      rMultiple: Number((numericPnl / 1500).toFixed(1)),
      emotion: 'Disciplined',
      notes: notes || 'Logged in VELTRIX frontend journal.',
    });
    setNotes('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <BookOpen className="w-5 h-5 text-[#3B82F6]" />
        <h1 className="text-base font-bold text-slate-900 dark:text-[#F1F5F9]">
          Trading Journal & Performance Log
        </h1>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs">
          <div className="text-[11px] text-[#94A3B8] flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-[#00C087]" /> Journal Net P&L
          </div>
          <div
            className={`text-xl font-mono-num font-bold mt-1 ${
              netPnl >= 0 ? 'text-[#00C087]' : 'text-[#FF5B6E]'
            }`}
          >
            {netPnl >= 0 ? '+' : ''}
            {formatINR(netPnl)}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs">
          <div className="text-[11px] text-[#94A3B8] flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-[#3B82F6]" /> Win Rate
          </div>
          <div className="text-xl font-mono-num font-bold text-slate-900 dark:text-[#F1F5F9] mt-1">
            {winRate}% <span className="text-xs font-normal text-[#94A3B8]">({wins}/{entries.length})</span>
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs">
          <div className="text-[11px] text-[#94A3B8] flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-amber-400" /> Avg R-Multiple
          </div>
          <div className="text-xl font-mono-num font-bold text-amber-400 mt-1">
            {avgR.toFixed(2)}R
          </div>
        </div>
      </div>

      {/* Quick Add Note Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end"
      >
        <div>
          <label className="text-[10px] text-[#94A3B8] block mb-1">Symbol</label>
          <input
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449] text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
          />
        </div>
        <div>
          <label className="text-[10px] text-[#94A3B8] block mb-1">Setup</label>
          <input
            value={setup}
            onChange={(e) => setSetup(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449] text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
          />
        </div>
        <div>
          <label className="text-[10px] text-[#94A3B8] block mb-1">Side</label>
          <select
            value={side}
            onChange={(e) => setSide(e.target.value as 'LONG' | 'SHORT')}
            className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449] text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
          >
            <option value="LONG">LONG</option>
            <option value="SHORT">SHORT</option>
          </select>
        </div>
        <div>
          <label className="text-[10px] text-[#94A3B8] block mb-1">P&L (₹)</label>
          <input
            type="number"
            value={pnl}
            onChange={(e) => setPnl(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono-num bg-slate-50 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449] text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
          />
        </div>
        <div>
          <label className="text-[10px] text-[#94A3B8] block mb-1">Trade Notes</label>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Execution takeaway..."
            className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449] text-slate-900 dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#3B82F6]"
          />
        </div>
        <button
          type="submit"
          className="px-3 py-1.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center gap-1 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Log Trade
        </button>
      </form>

      {/* Journal Table */}
      <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-[#263449] text-[10px] uppercase text-[#94A3B8]">
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-3">Symbol</th>
                <th className="py-2.5 px-3">Setup</th>
                <th className="py-2.5 px-3">Side</th>
                <th className="py-2.5 px-3 text-right">R-Mult</th>
                <th className="py-2.5 px-3 text-right">P&L</th>
                <th className="py-2.5 px-4">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#263449]">
              {entries.map((entry) => {
                const up = entry.pnl >= 0;
                return (
                  <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-[#1C2940]/65">
                    <td className="py-2.5 px-4 font-mono-num text-[11px] text-[#94A3B8] whitespace-nowrap">
                      {entry.date}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-[#F1F5F9]">
                      {entry.symbol}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-[#F1F5F9]">
                      {entry.setup}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          entry.side === 'LONG'
                            ? 'bg-[#00C087]/15 text-[#00C087]'
                            : 'bg-[#FF5B6E]/15 text-[#FF5B6E]'
                        }`}
                      >
                        {entry.side === 'LONG' ? (
                          <TrendingUp className="w-3 h-3" />
                        ) : (
                          <TrendingDown className="w-3 h-3" />
                        )}
                        {entry.side}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{entry.rMultiple}R</td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono-num font-bold ${
                        up ? 'text-[#00C087]' : 'text-[#FF5B6E]'
                      }`}
                    >
                      {up ? '+' : ''}
                      {formatINR(entry.pnl)}
                    </td>
                    <td className="py-2.5 px-4 text-[11px] text-slate-500 dark:text-[#94A3B8] max-w-xs truncate">
                      {entry.notes}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ==================== SETTINGS VIEW ==================== */
interface SettingsViewProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  liveSimEnabled: boolean;
  onToggleLiveSim: () => void;
  onResetDemo: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  onToggleTheme,
  liveSimEnabled,
  onToggleLiveSim,
  onResetDemo,
}) => {
  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex items-center gap-2">
        <Settings className="w-5 h-5 text-[#3B82F6]" />
        <h1 className="text-base font-bold text-slate-900 dark:text-[#F1F5F9]">
          Terminal UI Settings
        </h1>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs divide-y divide-slate-100 dark:divide-[#263449]">
        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-[#F1F5F9]">
              Appearance Theme
            </div>
            <div className="text-xs text-slate-500 dark:text-[#94A3B8]">
              Midnight Pro dark terminal mode is enabled by default for extended trading sessions.
            </div>
          </div>
          <button
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#263449] bg-slate-50 dark:bg-[#1C2940] text-xs font-semibold text-slate-800 dark:text-[#F1F5F9]"
          >
            {theme === 'dark' ? (
              <>
                <Moon className="w-3.5 h-3.5 text-[#3B82F6]" /> Midnight Pro
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-500" /> Light Mode
              </>
            )}
          </button>
        </div>

        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-[#F1F5F9]">
              Simulated Live Price Ticks
            </div>
            <div className="text-xs text-slate-500 dark:text-[#94A3B8]">
              Subtle dummy price jitter every 2.6 seconds (off by default for static UI viewing).
            </div>
          </div>
          <button
            onClick={onToggleLiveSim}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              liveSimEnabled
                ? 'bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/30'
                : 'bg-slate-200 dark:bg-[#1C2940] border border-transparent dark:border-[#263449] text-slate-600 dark:text-[#94A3B8]'
            }`}
          >
            {liveSimEnabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>

        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-[#F1F5F9]">
              Reset Demo Prototype State
            </div>
            <div className="text-xs text-slate-500 dark:text-[#94A3B8]">
              Restores default watchlist symbols and clears session preview orders.
            </div>
          </div>
          <button
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#FF5B6E]/35 bg-[#FF5B6E]/10 text-[#FF5B6E] text-xs font-semibold hover:bg-[#FF5B6E]/20"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#263449] bg-[#0B1120] overflow-hidden shadow-xs">
        <img
          src={`${import.meta.env.BASE_URL}veltrix-logo.jpg`}
          alt="VELTRIX — Trade • Analyze • Grow"
          className="w-full max-h-48 object-contain mx-auto bg-[#070B12]"
        />
      </div>

      <div className="rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/10 p-4 flex items-start gap-3 text-xs text-slate-700 dark:text-[#F1F5F9]">
        <ShieldCheck className="w-5 h-5 text-[#3B82F6] shrink-0 mt-0.5" />
        <div>
          <div className="font-bold text-slate-900 dark:text-[#F1F5F9]">
            VELTRIX Frontend UI Prototype Disclaimer
          </div>
          <p className="mt-1 leading-relaxed text-slate-600 dark:text-[#94A3B8]">
            VELTRIX Phase 1 is strictly a frontend React + TypeScript + Tailwind UI prototype.
            All NSE/BSE quotes, candlesticks, options chains, fundamentals, and orders use local
            dummy data with zero live broker or financial API connections.
          </p>
        </div>
      </div>
    </div>
  );
};
