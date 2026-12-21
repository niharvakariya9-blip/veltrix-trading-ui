import React, { useMemo, useState } from 'react';
import { Calendar, Layers, ShieldAlert } from 'lucide-react';
import type { OrderTicketPayload } from '../types/market';
import {
  formatCompactVolume,
  formatIndianNumber,
  formatINR,
  generateOptionsChain,
} from '../utils/marketDataGenerators';

interface OptionsChainViewProps {
  defaultUnderlying?: 'NIFTY' | 'BANKNIFTY';
  onOpenOrder: (payload: OrderTicketPayload) => void;
}

const EXPIRIES_BY_UNDERLYING: Record<'NIFTY' | 'BANKNIFTY', string[]> = {
  NIFTY: ['24 DEC 2026 (Weekly)', '31 DEC 2026 (Monthly)', '07 JAN 2027 (Weekly)', '28 JAN 2027 (Monthly)'],
  BANKNIFTY: ['24 DEC 2026 (Monthly)', '31 DEC 2026 (Next)', '28 JAN 2027 (Monthly)'],
};

export const OptionsChainView: React.FC<OptionsChainViewProps> = ({
  defaultUnderlying = 'NIFTY',
  onOpenOrder,
}) => {
  const [underlying, setUnderlying] = useState<'NIFTY' | 'BANKNIFTY'>(defaultUnderlying);
  const [expiry, setExpiry] = useState<string>(EXPIRIES_BY_UNDERLYING[defaultUnderlying][0]);
  const [highlightItm, setHighlightItm] = useState<boolean>(true);

  const handleUnderlyingChange = (next: 'NIFTY' | 'BANKNIFTY') => {
    setUnderlying(next);
    setExpiry(EXPIRIES_BY_UNDERLYING[next][0]);
  };

  const chain = useMemo(
    () => generateOptionsChain(underlying, expiry),
    [underlying, expiry]
  );

  const maxCallOi = useMemo(
    () => Math.max(...chain.rows.map((r) => r.call.oi), 1),
    [chain.rows]
  );
  const maxPutOi = useMemo(
    () => Math.max(...chain.rows.map((r) => r.put.oi), 1),
    [chain.rows]
  );

  const lotSize = underlying === 'NIFTY' ? 75 : 30;

  return (
    <div className="space-y-3.5">
      {/* Top Controls & Option Metrics Strip */}
      <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4.5 h-4.5 text-[#3B82F6]" />
            <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F1F5F9]">
              Options Chain
            </h1>
          </div>

          {/* NIFTY / BANKNIFTY Selector */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449]">
            {(['NIFTY', 'BANKNIFTY'] as const).map((u) => (
              <button
                key={u}
                onClick={() => handleUnderlyingChange(u)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
                  underlying === u
                    ? 'bg-[#3B82F6] text-white shadow-xs'
                    : 'text-slate-600 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
                }`}
              >
                {u}
              </button>
            ))}
          </div>

          {/* Expiry Selector */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#263449] bg-slate-50 dark:bg-[#1C2940]">
            <Calendar className="w-3.5 h-3.5 text-[#3B82F6]" />
            <select
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-800 dark:text-[#F1F5F9] focus:outline-none cursor-pointer"
            >
              {EXPIRIES_BY_UNDERLYING[underlying].map((exp) => (
                <option key={exp} value={exp} className="bg-white dark:bg-[#151F32]">
                  {exp}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Key Chain Stats */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-5 text-xs">
          <div>
            <span className="text-[10px] text-[#94A3B8] block">Spot Price</span>
            <span className="font-mono-num font-bold text-slate-900 dark:text-[#F1F5F9]">
              {formatIndianNumber(chain.spot)}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-[#94A3B8] block">ATM Strike</span>
            <span className="font-mono-num font-bold text-[#3B82F6]">{chain.atmStrike}</span>
          </div>
          <div>
            <span className="text-[10px] text-[#94A3B8] block">PCR (OI)</span>
            <span
              className={`font-mono-num font-bold ${
                chain.pcr >= 1 ? 'text-[#00C087]' : 'text-[#FF5B6E]'
              }`}
            >
              {chain.pcr.toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-[#94A3B8] block">Max Pain</span>
            <span className="font-mono-num font-bold text-amber-400">{chain.maxPain}</span>
          </div>
          <label className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-[#94A3B8] cursor-pointer">
            <input
              type="checkbox"
              checked={highlightItm}
              onChange={(e) => setHighlightItm(e.target.checked)}
              className="accent-[#3B82F6] rounded"
            />
            <span>Highlight ITM</span>
          </label>
        </div>
      </div>

      {/* Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500 dark:text-[#94A3B8]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#1C2940] border border-[#263449]" />
            ITM (In-The-Money)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#151F32] border border-[#263449]" />
            OTM (Out-of-The-Money)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#3B82F6] border border-[#3B82F6]" />
            ATM Strike
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] text-[#94A3B8]">
          <ShieldAlert className="w-3 h-3 text-[#3B82F6]" /> Click any Call/Put LTP to preview
          option order (Lot size: {lotSize})
        </span>
      </div>

      {/* Options Chain Table */}
      <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-xs">
            <thead>
              {/* Super Header: CALLS | STRIKE | PUTS */}
              <tr className="border-b border-slate-200 dark:border-[#263449] text-[11px] font-bold tracking-wider uppercase">
                <th
                  colSpan={5}
                  className="py-2 px-3 text-center bg-[#00C087]/10 text-[#00C087] border-r border-slate-200 dark:border-[#263449]"
                >
                  CALLS (CE)
                </th>
                <th className="py-2 px-3 text-center bg-slate-100 dark:bg-[#1C2940] text-slate-700 dark:text-[#F1F5F9] border-r border-slate-200 dark:border-[#263449]">
                  STRIKE
                </th>
                <th
                  colSpan={5}
                  className="py-2 px-3 text-center bg-[#FF5B6E]/10 text-[#FF5B6E]"
                >
                  PUTS (PE)
                </th>
              </tr>
              {/* Column Headers */}
              <tr className="border-b border-slate-200 dark:border-[#263449] text-[10px] uppercase tracking-wider text-[#94A3B8] bg-slate-50 dark:bg-[#0B1120]">
                <th className="py-2 px-2.5 text-right">OI</th>
                <th className="py-2 px-2.5 text-right">Chg in OI</th>
                <th className="py-2 px-2.5 text-right">Volume</th>
                <th className="py-2 px-2.5 text-right">IV %</th>
                <th className="py-2 px-2.5 text-right border-r border-slate-200 dark:border-[#263449]">
                  LTP
                </th>
                <th className="py-2 px-3 text-center font-bold text-slate-600 dark:text-[#F1F5F9] border-r border-slate-200 dark:border-[#263449]">
                  Price
                </th>
                <th className="py-2 px-2.5 text-left">LTP</th>
                <th className="py-2 px-2.5 text-right">IV %</th>
                <th className="py-2 px-2.5 text-right">Volume</th>
                <th className="py-2 px-2.5 text-right">Chg in OI</th>
                <th className="py-2 px-2.5 text-right">OI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#263449] font-mono-num">
              {chain.rows.map((row) => {
                const isAtm = row.strike === chain.atmStrike;
                const callItm = row.strike < chain.spot;
                const putItm = row.strike > chain.spot;

                const callBg =
                  highlightItm && callItm
                    ? 'bg-amber-500/[0.06] dark:bg-[#1C2940]/80'
                    : '';
                const putBg =
                  highlightItm && putItm
                    ? 'bg-amber-500/[0.06] dark:bg-[#1C2940]/80'
                    : '';

                const callOiPct = Math.round((row.call.oi / maxCallOi) * 100);
                const putOiPct = Math.round((row.put.oi / maxPutOi) * 100);

                return (
                  <tr
                    key={row.strike}
                    className={`transition-colors hover:bg-slate-100/70 dark:hover:bg-[#1C2940]/60 ${
                      isAtm ? 'ring-1 ring-inset ring-[#3B82F6]/70 bg-[#3B82F6]/[0.08]' : ''
                    }`}
                  >
                    {/* CALL OI with horizontal bar */}
                    <td className={`relative py-2 px-2.5 text-right ${callBg}`}>
                      <div
                        className="absolute inset-y-1 right-0 bg-[#00C087]/16 rounded-l"
                        style={{ width: `${callOiPct}%` }}
                      />
                      <span className="relative z-10 text-slate-800 dark:text-[#F1F5F9]">
                        {formatCompactVolume(row.call.oi)}
                      </span>
                    </td>
                    <td
                      className={`py-2 px-2.5 text-right ${callBg} ${
                        row.call.oiChange >= 0 ? 'text-[#00C087]' : 'text-[#FF5B6E]'
                      }`}
                    >
                      {row.call.oiChange >= 0 ? '+' : ''}
                      {formatCompactVolume(row.call.oiChange)}
                    </td>
                    <td className={`py-2 px-2.5 text-right text-slate-500 dark:text-[#94A3B8] ${callBg}`}>
                      {formatCompactVolume(row.call.volume)}
                    </td>
                    <td className={`py-2 px-2.5 text-right text-slate-500 dark:text-[#94A3B8] ${callBg}`}>
                      {row.call.iv.toFixed(1)}%
                    </td>
                    <td
                      className={`py-2 px-2.5 text-right border-r border-slate-200 dark:border-[#263449] ${callBg}`}
                    >
                      <button
                        onClick={() =>
                          onOpenOrder({
                            symbol: `${underlying} ${expiry.split(' ')[0]} ${expiry.split(' ')[1]} ${row.strike} CE`,
                            name: `${underlying} Call Option (${callItm ? 'ITM' : 'OTM'})`,
                            ltp: row.call.ltp,
                            side: 'BUY',
                            instrumentType: 'OPTION',
                            lotSize,
                          })
                        }
                        className="inline-flex flex-col items-end hover:underline cursor-pointer"
                      >
                        <span className="font-bold text-slate-900 dark:text-[#F1F5F9]">
                          {formatINR(row.call.ltp)}
                        </span>
                        <span
                          className={`text-[10px] ${
                            row.call.ltpChange >= 0 ? 'text-[#00C087]' : 'text-[#FF5B6E]'
                          }`}
                        >
                          {row.call.ltpChange >= 0 ? '+' : ''}
                          {row.call.ltpChange.toFixed(1)}%
                        </span>
                      </button>
                    </td>

                    {/* STRIKE PRICE */}
                    <td
                      className={`py-2 px-3 text-center font-bold border-r border-slate-200 dark:border-[#263449] ${
                        isAtm
                          ? 'bg-[#3B82F6] text-white'
                          : 'bg-slate-100/80 dark:bg-[#1C2940] text-slate-900 dark:text-[#F1F5F9]'
                      }`}
                    >
                      <div>{row.strike}</div>
                      {isAtm && <div className="text-[9px] font-sans tracking-wide opacity-90">ATM</div>}
                    </td>

                    {/* PUT LTP */}
                    <td className={`py-2 px-2.5 text-left ${putBg}`}>
                      <button
                        onClick={() =>
                          onOpenOrder({
                            symbol: `${underlying} ${expiry.split(' ')[0]} ${expiry.split(' ')[1]} ${row.strike} PE`,
                            name: `${underlying} Put Option (${putItm ? 'ITM' : 'OTM'})`,
                            ltp: row.put.ltp,
                            side: 'BUY',
                            instrumentType: 'OPTION',
                            lotSize,
                          })
                        }
                        className="inline-flex flex-col items-start hover:underline cursor-pointer"
                      >
                        <span className="font-bold text-slate-900 dark:text-[#F1F5F9]">
                          {formatINR(row.put.ltp)}
                        </span>
                        <span
                          className={`text-[10px] ${
                            row.put.ltpChange >= 0 ? 'text-[#00C087]' : 'text-[#FF5B6E]'
                          }`}
                        >
                          {row.put.ltpChange >= 0 ? '+' : ''}
                          {row.put.ltpChange.toFixed(1)}%
                        </span>
                      </button>
                    </td>
                    <td className={`py-2 px-2.5 text-right text-slate-500 dark:text-[#94A3B8] ${putBg}`}>
                      {row.put.iv.toFixed(1)}%
                    </td>
                    <td className={`py-2 px-2.5 text-right text-slate-500 dark:text-[#94A3B8] ${putBg}`}>
                      {formatCompactVolume(row.put.volume)}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-right ${putBg} ${
                        row.put.oiChange >= 0 ? 'text-[#00C087]' : 'text-[#FF5B6E]'
                      }`}
                    >
                      {row.put.oiChange >= 0 ? '+' : ''}
                      {formatCompactVolume(row.put.oiChange)}
                    </td>
                    {/* PUT OI with horizontal bar */}
                    <td className={`relative py-2 px-2.5 text-right ${putBg}`}>
                      <div
                        className="absolute inset-y-1 left-0 bg-[#FF5B6E]/16 rounded-r"
                        style={{ width: `${putOiPct}%` }}
                      />
                      <span className="relative z-10 text-slate-800 dark:text-[#F1F5F9]">
                        {formatCompactVolume(row.put.oi)}
                      </span>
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
