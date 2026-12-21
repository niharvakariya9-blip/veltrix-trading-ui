import React from 'react';
import { ArrowDownRight, ArrowUpRight, BarChart2, Flame, ShieldCheck } from 'lucide-react';
import type { MarketIndex } from '../types/market';
import { formatIndianNumber, formatINR } from '../utils/marketDataGenerators';
import { Sparkline } from './Sparkline';

interface IndicesBarProps {
  indices: MarketIndex[];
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
  demoFunds: number;
  portfolioPnl: number;
  liveSimEnabled: boolean;
  onSelectIndexForOptions?: (indexId: 'NIFTY' | 'BANKNIFTY') => void;
}

export const IndicesBar: React.FC<IndicesBarProps> = ({
  indices,
  marketBreadth,
  demoFunds,
  portfolioPnl,
  liveSimEnabled,
  onSelectIndexForOptions,
}) => {
  const totalBreadth = marketBreadth.advances + marketBreadth.declines + marketBreadth.unchanged;
  const advPct = Math.round((marketBreadth.advances / Math.max(1, totalBreadth)) * 100);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
      {indices.map((idx) => {
        const up = idx.change >= 0;
        const canOpenOptions = idx.id === 'NIFTY50' || idx.id === 'BANKNIFTY';
        return (
          <div
            key={idx.id}
            onClick={() => {
              if (canOpenOptions && onSelectIndexForOptions) {
                onSelectIndexForOptions(idx.id === 'NIFTY50' ? 'NIFTY' : 'BANKNIFTY');
              }
            }}
            className={`group rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] p-3.5 shadow-xs transition-colors hover:border-slate-300 dark:hover:border-[#3B82F6]/50 ${
              canOpenOptions ? 'cursor-pointer' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold tracking-wide text-slate-900 dark:text-[#F1F5F9]">
                    {idx.name}
                  </span>
                  <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-slate-100 dark:bg-[#1C2940] text-slate-500 dark:text-[#94A3B8] border border-transparent dark:border-[#263449]">
                    {idx.exchange}
                  </span>
                  {canOpenOptions && (
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-[#3B82F6] font-medium">
                      Chain →
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex items-baseline gap-2 font-mono-num">
                  <span className="text-lg sm:text-xl font-bold text-slate-900 dark:text-[#F1F5F9]">
                    {formatIndianNumber(idx.price)}
                  </span>
                </div>
              </div>
              <Sparkline data={idx.sparkline} positive={up} width={82} height={32} />
            </div>

            <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-[#263449] flex items-center justify-between text-[11px]">
              <div
                className={`flex items-center gap-1 font-mono-num font-semibold ${
                  up ? 'text-[#00C087]' : 'text-[#FF5B6E]'
                }`}
              >
                {up ? (
                  <ArrowUpRight className="w-3.5 h-3.5" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5" />
                )}
                <span>
                  {up ? '+' : ''}
                  {formatIndianNumber(idx.change)} ({up ? '+' : ''}
                  {idx.changePercent.toFixed(2)}%)
                </span>
              </div>
              <span className="text-[10px] text-[#94A3B8] font-mono-num">
                H {formatIndianNumber(idx.high, 0)} • L {formatIndianNumber(idx.low, 0)}
              </span>
            </div>
          </div>
        );
      })}

      {/* Today's Market Gain/Loss & Market Status Card */}
      <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] p-3.5 shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#00C087]" />
            <span className="text-xs font-bold text-slate-900 dark:text-[#F1F5F9]">
              Market Pulse & Day P&L
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
              liveSimEnabled
                ? 'bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/25'
                : 'bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/25'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                liveSimEnabled ? 'bg-[#00C087]' : 'bg-[#3B82F6]'
              }`}
            />
            {liveSimEnabled ? 'MARKET OPEN' : 'STATIC UI'}
          </span>
        </div>

        <div className="mt-2 flex items-baseline justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#94A3B8]">
              Demo Funds • Day P&amp;L
            </div>
            <div className="text-sm sm:text-base font-bold font-mono-num text-[#F1F5F9]">
              {formatINR(demoFunds)}{' '}
              <span
                className={`text-xs font-semibold ${
                  portfolioPnl > 0
                    ? 'text-[#00C087]'
                    : portfolioPnl < 0
                      ? 'text-[#FF5B6E]'
                      : 'text-[#94A3B8]'
                }`}
              >
                ({portfolioPnl >= 0 ? '+' : ''}
                {formatINR(portfolioPnl)})
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-[#94A3B8] flex items-center justify-end gap-1">
              <Flame className="w-3 h-3 text-amber-400" /> India VIX
            </div>
            <div className="text-xs font-semibold font-mono-num text-slate-800 dark:text-[#F1F5F9]">
              {marketBreadth.indiaVix.toFixed(2)}{' '}
              <span className="text-[#00C087]">({marketBreadth.indiaVixChange}%)</span>
            </div>
          </div>
        </div>

        {/* Advance/Decline Bar */}
        <div className="mt-2.5">
          <div className="flex items-center justify-between text-[10px] mb-1">
            <span className="text-[#00C087] font-medium flex items-center gap-1">
              <BarChart2 className="w-3 h-3" /> Adv {marketBreadth.advances}
            </span>
            <span className="text-[#94A3B8] font-mono-num">PCR {marketBreadth.pcrNifty}</span>
            <span className="text-[#FF5B6E] font-medium">Dec {marketBreadth.declines}</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#FF5B6E]/25 overflow-hidden flex">
            <div
              className="h-full bg-[#00C087] transition-all duration-300"
              style={{ width: `${advPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
