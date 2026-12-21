import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  CandlestickChart,
  Check,
  Filter,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import type { OrderTicketPayload, Stock } from '../types/market';
import {
  formatCompactVolume,
  formatINR,
  formatMarketCap,
} from '../utils/marketDataGenerators';

interface StockScreenerViewProps {
  stocks: Stock[];
  watchlistSymbols: string[];
  onToggleWatchlist: (symbol: string) => void;
  onOpenChart: (symbol: string) => void;
  onOpenOrder: (payload: OrderTicketPayload) => void;
}

type PresetId =
  | 'all'
  | 'gainers'
  | 'losers'
  | 'volume_surge'
  | 'value_pe'
  | 'large_cap'
  | 'near_high';

type SortKey = 'symbol' | 'price' | 'changePercent' | 'volume' | 'relVol' | 'marketCapCr' | 'peRatio';

const PRESETS: { id: PresetId; label: string }[] = [
  { id: 'all', label: 'All NSE Stocks' },
  { id: 'gainers', label: 'Bullish (> +1.5%)' },
  { id: 'losers', label: 'Bearish (< -1.0%)' },
  { id: 'volume_surge', label: 'Volume Surge (> 1.15x)' },
  { id: 'value_pe', label: 'Value P/E (< 22x)' },
  { id: 'large_cap', label: 'Mega Cap (> ₹5L Cr)' },
  { id: 'near_high', label: 'Near 52W High' },
];

export const StockScreenerView: React.FC<StockScreenerViewProps> = ({
  stocks,
  watchlistSymbols,
  onToggleWatchlist,
  onOpenChart,
  onOpenOrder,
}) => {
  const [preset, setPreset] = useState<PresetId>('all');
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState('All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxPe, setMaxPe] = useState<number>(100);
  const [sortKey, setSortKey] = useState<SortKey>('changePercent');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const sectors = useMemo(
    () => ['All', ...Array.from(new Set(stocks.map((s) => s.sector)))],
    [stocks]
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'symbol' ? 'asc' : 'desc');
    }
  };

  const resetFilters = () => {
    setPreset('all');
    setSearch('');
    setSector('All');
    setMinPrice('');
    setMaxPrice('');
    setMaxPe(100);
  };

  const filtered = useMemo(() => {
    return stocks
      .filter((s) => {
        const q = search.trim().toLowerCase();
        if (q && !s.symbol.toLowerCase().includes(q) && !s.name.toLowerCase().includes(q)) {
          return false;
        }
        if (sector !== 'All' && s.sector !== sector) return false;
        if (minPrice && s.price < Number(minPrice)) return false;
        if (maxPrice && s.price > Number(maxPrice)) return false;
        if (s.peRatio > maxPe) return false;

        const relVol = s.volume / Math.max(1, s.avgVolume);
        const distFrom52WHighPct = ((s.week52High - s.price) / s.week52High) * 100;

        if (preset === 'gainers' && s.changePercent <= 1.5) return false;
        if (preset === 'losers' && s.changePercent >= -1.0) return false;
        if (preset === 'volume_surge' && relVol <= 1.15) return false;
        if (preset === 'value_pe' && s.peRatio >= 22) return false;
        if (preset === 'large_cap' && s.marketCapCr <= 500000) return false;
        if (preset === 'near_high' && distFrom52WHighPct > 10) return false;
        return true;
      })
      .sort((a, b) => {
        const relA = a.volume / Math.max(1, a.avgVolume);
        const relB = b.volume / Math.max(1, b.avgVolume);
        let cmp = 0;
        if (sortKey === 'symbol') cmp = a.symbol.localeCompare(b.symbol);
        else if (sortKey === 'relVol') cmp = relA - relB;
        else cmp = a[sortKey] - b[sortKey];
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [stocks, search, sector, minPrice, maxPrice, maxPe, preset, sortKey, sortDir]);

  return (
    <div className="space-y-4">
      {/* Header & Presets */}
      <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-[#3B82F6]" />
            <div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F1F5F9]">
                NSE Stock Screener
              </h1>
              <p className="text-[11px] text-[#94A3B8]">
                Filter Indian equities by price action, relative volume, valuation, and market cap
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono-num px-2.5 py-1 rounded-md bg-[#1C2940] border border-[#263449] text-[#F1F5F9]">
              Matches: <strong className="text-[#3B82F6]">{filtered.length}</strong> / {stocks.length}
            </span>
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#263449] bg-slate-50 dark:bg-[#1C2940] text-[11px] font-semibold text-slate-700 dark:text-[#F1F5F9] hover:border-[#3B82F6]"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
        </div>

        {/* Preset Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => setPreset(p.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                preset === p.id
                  ? 'bg-[#3B82F6] text-white border-[#3B82F6]'
                  : 'border-slate-200 dark:border-[#263449] bg-slate-50 dark:bg-[#1C2940] text-slate-600 dark:text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Multi-Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-1 border-t border-slate-100 dark:border-[#263449]">
          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449]">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Symbol or company..."
              className="w-full bg-transparent text-xs text-slate-900 dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449]">
            <Filter className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
            <select
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              className="w-full bg-transparent text-xs text-slate-900 dark:text-[#F1F5F9] focus:outline-none"
            >
              {sectors.map((sec) => (
                <option key={sec} value={sec} className="bg-white dark:bg-[#151F32]">
                  {sec === 'All' ? 'All Sectors' : sec}
                </option>
              ))}
            </select>
          </div>

          <input
            type="number"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min Price (₹)"
            className="px-2.5 py-1.5 rounded-lg text-xs font-mono-num bg-slate-100 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449] text-slate-900 dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#3B82F6]"
          />

          <input
            type="number"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max Price (₹)"
            className="px-2.5 py-1.5 rounded-lg text-xs font-mono-num bg-slate-100 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449] text-slate-900 dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#3B82F6]"
          />

          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449]">
            <span className="text-[11px] text-[#94A3B8] whitespace-nowrap">Max P/E: {maxPe}x</span>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={maxPe}
              onChange={(e) => setMaxPe(Number(e.target.value))}
              className="w-24 accent-[#3B82F6] cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#263449] bg-slate-50 dark:bg-[#0B1120] text-[10px] uppercase tracking-wider text-[#94A3B8]">
                <th className="py-2.5 px-4">
                  <button
                    onClick={() => toggleSort('symbol')}
                    className="inline-flex items-center gap-1 hover:text-[#F1F5F9]"
                  >
                    Symbol <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3">Sector</th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    onClick={() => toggleSort('price')}
                    className="inline-flex items-center gap-1 hover:text-[#F1F5F9]"
                  >
                    LTP <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    onClick={() => toggleSort('changePercent')}
                    className="inline-flex items-center gap-1 hover:text-[#F1F5F9]"
                  >
                    Change % <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    onClick={() => toggleSort('volume')}
                    className="inline-flex items-center gap-1 hover:text-[#F1F5F9]"
                  >
                    Volume <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    onClick={() => toggleSort('relVol')}
                    className="inline-flex items-center gap-1 hover:text-[#F1F5F9]"
                  >
                    Rel Vol <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    onClick={() => toggleSort('marketCapCr')}
                    className="inline-flex items-center gap-1 hover:text-[#F1F5F9]"
                  >
                    Mkt Cap <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    onClick={() => toggleSort('peRatio')}
                    className="inline-flex items-center gap-1 hover:text-[#F1F5F9]"
                  >
                    P/E <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#263449]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-xs text-[#94A3B8]">
                    No stocks match these screener criteria. Try adjusting filters or preset.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const up = s.change >= 0;
                  const relVol = s.volume / Math.max(1, s.avgVolume);
                  const inWl = watchlistSymbols.includes(s.symbol);
                  return (
                    <tr
                      key={s.symbol}
                      className="hover:bg-slate-50 dark:hover:bg-[#1C2940]/65 transition-colors"
                    >
                      <td className="py-2.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-[#F1F5F9]">{s.symbol}</div>
                        <div className="text-[10px] text-[#94A3B8] truncate max-w-[160px]">
                          {s.name}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-[#94A3B8]">{s.sector}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-slate-900 dark:text-[#F1F5F9]">
                        {formatINR(s.price)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-bold">
                        <span
                          className={`px-2 py-0.5 rounded ${
                            up
                              ? 'bg-[#00C087]/15 text-[#00C087]'
                              : 'bg-[#FF5B6E]/15 text-[#FF5B6E]'
                          }`}
                        >
                          {up ? '+' : ''}
                          {s.changePercent.toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-slate-700 dark:text-[#F1F5F9]">
                        {formatCompactVolume(s.volume)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-num font-semibold ${
                          relVol >= 1.15 ? 'text-[#3B82F6]' : 'text-[#94A3B8]'
                        }`}
                      >
                        {relVol.toFixed(2)}x
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-slate-700 dark:text-[#F1F5F9]">
                        {formatMarketCap(s.marketCapCr)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-[#94A3B8]">
                        {s.peRatio.toFixed(1)}x
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onToggleWatchlist(s.symbol)}
                            title={inWl ? 'Remove from active Watchlist' : 'Add to active Watchlist'}
                            className={`p-1.5 rounded-md border transition-colors ${
                              inWl
                                ? 'bg-[#00C087]/15 border-[#00C087]/35 text-[#00C087]'
                                : 'border-slate-200 dark:border-[#263449] text-[#94A3B8] hover:text-[#3B82F6]'
                            }`}
                          >
                            {inWl ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            onClick={() => onOpenChart(s.symbol)}
                            title="Open Live Chart"
                            className="p-1.5 rounded-md border border-slate-200 dark:border-[#263449] text-[#94A3B8] hover:text-[#3B82F6] hover:border-[#3B82F6]"
                          >
                            <CandlestickChart className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() =>
                              onOpenOrder({
                                symbol: s.symbol,
                                name: s.name,
                                ltp: s.price,
                                side: 'BUY',
                              })
                            }
                            className="px-2 py-1 rounded bg-[#00C087] hover:bg-[#00a875] text-white text-[10px] font-bold"
                          >
                            B
                          </button>
                          <button
                            onClick={() =>
                              onOpenOrder({
                                symbol: s.symbol,
                                name: s.name,
                                ltp: s.price,
                                side: 'SELL',
                              })
                            }
                            className="px-2 py-1 rounded bg-[#FF5B6E] hover:bg-[#e64b5d] text-white text-[10px] font-bold"
                          >
                            S
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
