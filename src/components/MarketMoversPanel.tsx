import React, { useState } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, Flame, Globe2 } from 'lucide-react';
import type { SectorPerformance, Stock } from '../types/market';
import { formatCompactVolume, formatINR } from '../utils/marketDataGenerators';

interface MarketMoversPanelProps {
  stocks: Stock[];
  sectors: SectorPerformance[];
  marketBreadth: {
    fiiNetCr: number;
    diiNetCr: number;
    advances: number;
    declines: number;
  };
  selectedSymbol: string;
  onSelectStock: (symbol: string) => void;
  onOpenOverviewTab: () => void;
}

type MoverTab = 'gainers' | 'losers' | 'active';

export const MarketMoversPanel: React.FC<MarketMoversPanelProps> = ({
  stocks,
  sectors,
  marketBreadth,
  selectedSymbol,
  onSelectStock,
  onOpenOverviewTab,
}) => {
  const [tab, setTab] = useState<MoverTab>('gainers');

  const gainers = [...stocks]
    .filter((s) => s.changePercent > 0)
    .sort((a, b) => b.changePercent - a.changePercent)
    .slice(0, 6);

  const losers = [...stocks]
    .filter((s) => s.changePercent < 0)
    .sort((a, b) => a.changePercent - b.changePercent)
    .slice(0, 6);

  const active = [...stocks]
    .sort((a, b) => b.volume * b.price - a.volume * a.price)
    .slice(0, 6);

  const list = tab === 'gainers' ? gainers : tab === 'losers' ? losers : active;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5">
      {/* Top Gainers / Top Losers / Most Active */}
      <div className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-[#263449] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-400" />
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              NSE Market Movers
            </h2>
          </div>

          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449]">
            {(
              [
                { id: 'gainers', label: 'Top Gainers' },
                { id: 'losers', label: 'Top Losers' },
                { id: 'active', label: 'Most Active' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  tab === t.id
                    ? 'bg-[#3B82F6] text-white shadow-xs'
                    : 'text-slate-600 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-[#263449] text-[10px] uppercase tracking-wider text-[#94A3B8]">
                <th className="py-2 px-4 font-semibold">Stock</th>
                <th className="py-2 px-3 font-semibold text-right">LTP</th>
                <th className="py-2 px-3 font-semibold text-right">Change</th>
                <th className="py-2 px-3 font-semibold text-right hidden sm:table-cell">Day Range</th>
                <th className="py-2 px-4 font-semibold text-right">Volume</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#263449] text-xs">
              {list.map((s) => {
                const up = s.change >= 0;
                const selected = s.symbol === selectedSymbol;
                return (
                  <tr
                    key={s.symbol}
                    onClick={() => onSelectStock(s.symbol)}
                    className={`cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#3B82F6]/12'
                        : 'hover:bg-slate-50 dark:hover:bg-[#1C2940]/65'
                    }`}
                  >
                    <td className="py-2.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-[#F1F5F9]">{s.symbol}</div>
                      <div className="text-[10px] text-[#94A3B8] truncate max-w-[160px]">
                        {s.name}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-slate-900 dark:text-[#F1F5F9]">
                      {formatINR(s.price)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-semibold">
                      <span
                        className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md ${
                          up
                            ? 'bg-[#00C087]/15 text-[#00C087]'
                            : 'bg-[#FF5B6E]/15 text-[#FF5B6E]'
                        }`}
                      >
                        {up ? (
                          <ArrowUpRight className="w-3 h-3" />
                        ) : (
                          <ArrowDownRight className="w-3 h-3" />
                        )}
                        {up ? '+' : ''}
                        {s.changePercent.toFixed(2)}%
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-[11px] text-slate-500 dark:text-[#94A3B8] hidden sm:table-cell">
                      {s.dayLow.toFixed(0)} – {s.dayHigh.toFixed(0)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-num text-slate-600 dark:text-[#F1F5F9]">
                      {formatCompactVolume(s.volume)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Market Overview & Sectoral Snapshot */}
      <div className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs p-4 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-[#3B82F6]" />
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Market Overview • Sectors
            </h2>
          </div>
          <button
            onClick={onOpenOverviewTab}
            className="text-[11px] font-semibold text-[#3B82F6] hover:underline"
          >
            Full View →
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {sectors.slice(0, 6).map((sec) => {
            const up = sec.changePercent >= 0;
            return (
              <div
                key={sec.name}
                onClick={() => {
                  const found = stocks.find((st) => st.symbol === sec.topStock);
                  if (found) onSelectStock(found.symbol);
                }}
                className={`p-2.5 rounded-lg border cursor-pointer transition-colors ${
                  up
                    ? 'border-[#00C087]/25 bg-[#00C087]/[0.06] hover:bg-[#00C087]/12'
                    : 'border-[#FF5B6E]/25 bg-[#FF5B6E]/[0.06] hover:bg-[#FF5B6E]/12'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-slate-800 dark:text-[#F1F5F9] truncate">
                    {sec.name.replace('NIFTY ', '')}
                  </span>
                  <span
                    className={`text-[11px] font-mono-num font-bold ${
                      up ? 'text-[#00C087]' : 'text-[#FF5B6E]'
                    }`}
                  >
                    {up ? '+' : ''}
                    {sec.changePercent.toFixed(2)}%
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] text-[#94A3B8] font-mono-num">
                  <span>Leader: {sec.topStock}</span>
                  <span>
                    {sec.advances}↑ / {sec.declines}↓
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Institutional FII/DII Summary */}
        <div className="pt-2.5 border-t border-slate-100 dark:border-[#263449] flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-[#94A3B8] text-[11px]">
            <Activity className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>FII / DII Cash Flow (Dummy)</span>
          </div>
          <div className="flex items-center gap-3 font-mono-num text-[11px]">
            <span className="text-[#00C087] font-semibold">
              FII +₹{marketBreadth.fiiNetCr.toFixed(0)} Cr
            </span>
            <span className="text-[#00C087] font-semibold">
              DII +₹{marketBreadth.diiNetCr.toFixed(0)} Cr
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
