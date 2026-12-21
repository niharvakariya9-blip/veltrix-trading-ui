import React from 'react';
import { Building2, Info, TrendingDown, TrendingUp } from 'lucide-react';
import type { OrderTicketPayload, Stock } from '../types/market';
import {
  formatCompactVolume,
  formatINR,
  formatMarketCap,
} from '../utils/marketDataGenerators';

interface StockDetailsPanelProps {
  stock: Stock;
  onOpenOrder: (payload: OrderTicketPayload) => void;
}

export const StockDetailsPanel: React.FC<StockDetailsPanelProps> = ({ stock, onOpenOrder }) => {
  const up = stock.change >= 0;

  const daySpan = Math.max(0.01, stock.dayHigh - stock.dayLow);
  const dayPct = Math.min(100, Math.max(0, ((stock.price - stock.dayLow) / daySpan) * 100));

  const w52Span = Math.max(0.01, stock.week52High - stock.week52Low);
  const w52Pct = Math.min(100, Math.max(0, ((stock.price - stock.week52Low) / w52Span) * 100));

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs p-4 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">{stock.symbol}</h3>
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/25">
              {stock.exchange}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1C2940] text-slate-500 dark:text-[#94A3B8] border border-transparent dark:border-[#263449]">
              {stock.sector}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-[#94A3B8] truncate mt-0.5">
            {stock.name}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() =>
              onOpenOrder({ symbol: stock.symbol, name: stock.name, ltp: stock.price, side: 'BUY' })
            }
            className="px-2.5 py-1 rounded-md bg-[#00C087] hover:bg-[#00a875] text-white text-[11px] font-bold transition-colors"
          >
            Buy
          </button>
          <button
            onClick={() =>
              onOpenOrder({ symbol: stock.symbol, name: stock.name, ltp: stock.price, side: 'SELL' })
            }
            className="px-2.5 py-1 rounded-md bg-[#FF5B6E] hover:bg-[#e64b5d] text-white text-[11px] font-bold transition-colors"
          >
            Sell
          </button>
        </div>
      </div>

      {/* Price Block */}
      <div className="flex items-baseline justify-between border-b border-slate-100 dark:border-[#263449] pb-3">
        <div className="font-mono-num">
          <span className="text-2xl font-bold text-slate-900 dark:text-[#F1F5F9]">
            {formatINR(stock.price)}
          </span>
        </div>
        <div
          className={`flex items-center gap-1 text-xs font-mono-num font-semibold ${
            up ? 'text-[#00C087]' : 'text-[#FF5B6E]'
          }`}
        >
          {up ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
          <span>
            {up ? '+' : ''}
            {stock.change.toFixed(2)} ({up ? '+' : ''}
            {stock.changePercent.toFixed(2)}%)
          </span>
        </div>
      </div>

      {/* Day Range & 52-Week Range Sliders */}
      <div className="space-y-3">
        <div>
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="text-[#94A3B8]">Day Low</span>
            <span className="font-semibold text-slate-700 dark:text-[#F1F5F9]">Day Range</span>
            <span className="text-[#94A3B8]">Day High</span>
          </div>
          <div className="flex items-center justify-between text-xs font-mono-num font-semibold text-slate-800 dark:text-[#F1F5F9] mb-1.5">
            <span>{formatINR(stock.dayLow)}</span>
            <span>{formatINR(stock.dayHigh)}</span>
          </div>
          <div className="relative h-1.5 rounded-full bg-slate-200 dark:bg-[#1C2940]">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-[#00C087]"
              style={{ width: `${dayPct}%` }}
            />
            <span
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#F1F5F9] border-2 border-[#3B82F6] shadow"
              style={{ left: `${dayPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="text-[#94A3B8]">52W Low</span>
            <span className="font-semibold text-slate-700 dark:text-[#F1F5F9]">52-Week Range</span>
            <span className="text-[#94A3B8]">52W High</span>
          </div>
          <div className="flex items-center justify-between text-xs font-mono-num font-semibold text-slate-800 dark:text-[#F1F5F9] mb-1.5">
            <span>{formatINR(stock.week52Low)}</span>
            <span>{formatINR(stock.week52High)}</span>
          </div>
          <div className="relative h-1.5 rounded-full bg-slate-200 dark:bg-[#1C2940]">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-[#3B82F6]/80"
              style={{ width: `${w52Pct}%` }}
            />
            <span
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#F1F5F9] border-2 border-[#3B82F6] shadow"
              style={{ left: `${w52Pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#1C2940] border border-slate-100 dark:border-[#263449]">
          <div className="text-[10px] text-[#94A3B8]">Open Price</div>
          <div className="text-xs font-mono-num font-semibold text-slate-900 dark:text-[#F1F5F9] mt-0.5">
            {formatINR(stock.open)}
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#1C2940] border border-slate-100 dark:border-[#263449]">
          <div className="text-[10px] text-[#94A3B8]">Previous Close</div>
          <div className="text-xs font-mono-num font-semibold text-slate-900 dark:text-[#F1F5F9] mt-0.5">
            {formatINR(stock.prevClose)}
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#1C2940] border border-slate-100 dark:border-[#263449]">
          <div className="text-[10px] text-[#94A3B8]">Volume</div>
          <div className="text-xs font-mono-num font-semibold text-slate-900 dark:text-[#F1F5F9] mt-0.5">
            {formatCompactVolume(stock.volume)}
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#1C2940] border border-slate-100 dark:border-[#263449]">
          <div className="text-[10px] text-[#94A3B8]">Market Cap</div>
          <div className="text-xs font-mono-num font-semibold text-slate-900 dark:text-[#F1F5F9] mt-0.5">
            {formatMarketCap(stock.marketCapCr)}
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#1C2940] border border-slate-100 dark:border-[#263449]">
          <div className="text-[10px] text-[#94A3B8]">P/E Ratio • P/B</div>
          <div className="text-xs font-mono-num font-semibold text-slate-900 dark:text-[#F1F5F9] mt-0.5">
            {stock.peRatio.toFixed(1)}x • {stock.pbRatio.toFixed(2)}x
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#1C2940] border border-slate-100 dark:border-[#263449]">
          <div className="text-[10px] text-[#94A3B8]">Dividend Yield</div>
          <div className="text-xs font-mono-num font-semibold text-slate-900 dark:text-[#F1F5F9] mt-0.5">
            {stock.divYield.toFixed(2)}%
          </div>
        </div>
      </div>

      {/* Company Overview */}
      <div className="pt-2 border-t border-slate-100 dark:border-[#263449]">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-[#F1F5F9] mb-1.5">
          <Building2 className="w-3.5 h-3.5 text-[#3B82F6]" />
          <span>Company Overview</span>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-[#94A3B8]">
          {stock.overview}
        </p>
        <div className="mt-2 flex items-center gap-1 text-[10px] text-[#94A3B8]">
          <Info className="w-3 h-3" />
          <span>Simulated fundamentals for UI prototype demonstration.</span>
        </div>
      </div>
    </div>
  );
};
