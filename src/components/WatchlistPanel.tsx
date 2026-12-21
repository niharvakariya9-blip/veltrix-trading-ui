import React, { useState } from 'react';
import { ArrowDownUp, Check, Plus, Search, Trash2, X } from 'lucide-react';
import type { OrderTicketPayload, Stock, WatchlistBucket } from '../types/market';
import { formatINR } from '../utils/marketDataGenerators';
import { Sparkline } from './Sparkline';

interface WatchlistPanelProps {
  allStocks: Stock[];
  watchlists: WatchlistBucket[];
  activeWatchlistId: string;
  onSelectWatchlistTab: (id: string) => void;
  selectedSymbol: string;
  onSelectStock: (symbol: string) => void;
  onAddStock: (symbol: string) => void;
  onRemoveStock: (symbol: string) => void;
  onOpenOrder: (payload: OrderTicketPayload) => void;
  fullView?: boolean;
}

type WlSort = 'default' | 'symbol' | 'change' | 'price';

export const WatchlistPanel: React.FC<WatchlistPanelProps> = ({
  allStocks,
  watchlists,
  activeWatchlistId,
  onSelectWatchlistTab,
  selectedSymbol,
  onSelectStock,
  onAddStock,
  onRemoveStock,
  onOpenOrder,
  fullView = false,
}) => {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<WlSort>('default');
  const [showAddPicker, setShowAddPicker] = useState(false);

  const activeBucket = watchlists.find((w) => w.id === activeWatchlistId) ?? watchlists[0];
  const watchlistSymbols = activeBucket?.symbols ?? [];

  const watchlistStocks = watchlistSymbols
    .map((sym) => allStocks.find((s) => s.symbol === sym))
    .filter((s): s is Stock => Boolean(s));

  const filteredWatchlist = watchlistStocks
    .filter((s) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortBy === 'symbol') return a.symbol.localeCompare(b.symbol);
      if (sortBy === 'change') return b.changePercent - a.changePercent;
      if (sortBy === 'price') return b.price - a.price;
      return 0;
    });

  const availableToAdd = allStocks.filter((s) => !watchlistSymbols.includes(s.symbol));

  const cycleSort = () => {
    const order: WlSort[] = ['default', 'change', 'price', 'symbol'];
    setSortBy((curr) => order[(order.indexOf(curr) + 1) % order.length]);
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xs flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-[#263449] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
            Watchlist
          </h2>
          <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1C2940] text-slate-500 dark:text-[#94A3B8] border border-transparent dark:border-[#263449]">
            {watchlistStocks.length} / {allStocks.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={cycleSort}
            title={`Sort: ${sortBy}`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold border border-slate-200 dark:border-[#263449] bg-slate-50 dark:bg-[#1C2940] text-slate-600 dark:text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            <ArrowDownUp className="w-3 h-3 text-[#3B82F6]" />
            <span className="capitalize">{sortBy}</span>
          </button>
          <button
            onClick={() => setShowAddPicker((p) => !p)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
              showAddPicker
                ? 'bg-slate-200 dark:bg-[#1C2940] text-slate-800 dark:text-[#F1F5F9] border border-transparent dark:border-[#263449]'
                : 'bg-[#3B82F6] hover:bg-[#2563EB] text-white'
            }`}
          >
            {showAddPicker ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{showAddPicker ? 'Done' : 'Add'}</span>
          </button>
        </div>
      </div>

      {/* Add Stock Drawer */}
      {showAddPicker && (
        <div className="p-3 border-b border-slate-200 dark:border-[#263449] bg-slate-50 dark:bg-[#1C2940]/60">
          <div className="text-[11px] font-semibold text-slate-600 dark:text-[#F1F5F9] mb-2">
            Add to {activeBucket?.name}
          </div>
          {availableToAdd.length === 0 ? (
            <div className="text-[11px] text-[#00C087] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" /> All available NSE stocks are already in this watchlist!
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
              {availableToAdd.map((s) => (
                <button
                  key={s.symbol}
                  onClick={() => onAddStock(s.symbol)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] hover:border-[#3B82F6] text-[11px] font-medium text-slate-700 dark:text-[#F1F5F9] transition-colors"
                >
                  <Plus className="w-3 h-3 text-[#3B82F6]" />
                  <span>{s.symbol}</span>
                  <span className="font-mono-num text-[10px] text-[#94A3B8]">
                    {formatINR(s.price, 0)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Search & Multi-Watchlist Tabs */}
      <div className="p-2.5 border-b border-slate-100 dark:border-[#263449] space-y-2">
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449]">
          <Search className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter watchlist symbols..."
            className="w-full bg-transparent text-xs text-slate-900 dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none"
          />
          {search && (
            <button onClick={() => setSearch('')} className="text-[#94A3B8] hover:text-[#F1F5F9]">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {watchlists.map((wl) => (
            <button
              key={wl.id}
              onClick={() => onSelectWatchlistTab(wl.id)}
              className={`px-2.5 py-1 rounded-md text-[10px] font-semibold whitespace-nowrap transition-colors ${
                wl.id === activeBucket?.id
                  ? 'bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/35'
                  : 'text-slate-500 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-[#1C2940]'
              }`}
            >
              {wl.name} ({wl.symbols.length})
            </button>
          ))}
        </div>
      </div>

      {/* Watchlist Items */}
      <div
        className={`divide-y divide-slate-100 dark:divide-[#263449] overflow-y-auto ${
          fullView ? 'max-h-[640px]' : 'max-h-[370px]'
        }`}
      >
        {filteredWatchlist.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#94A3B8]">
            No stocks in {activeBucket?.name}. Click &ldquo;+ Add&rdquo; above to add NSE symbols.
          </div>
        ) : (
          filteredWatchlist.map((stock) => {
            const selected = stock.symbol === selectedSymbol;
            const up = stock.change >= 0;
            return (
              <div
                key={stock.symbol}
                onClick={() => onSelectStock(stock.symbol)}
                className={`group relative px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  selected
                    ? 'bg-[#3B82F6]/12 border-l-2 border-l-[#3B82F6]'
                    : 'hover:bg-slate-50 dark:hover:bg-[#1C2940]/70'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        up ? 'bg-[#00C087]' : 'bg-[#FF5B6E]'
                      }`}
                    />
                    <span className="font-bold text-xs text-slate-900 dark:text-[#F1F5F9] truncate">
                      {stock.symbol}
                    </span>
                    <span className="text-[9px] text-[#94A3B8] font-medium">NSE</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] truncate mt-0.5">
                    {stock.name}
                  </p>
                </div>

                {fullView && (
                  <div className="hidden sm:block">
                    <Sparkline data={stock.sparkline} positive={up} width={72} height={24} />
                  </div>
                )}

                {/* Price + Hover Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="hidden group-hover:flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenOrder({
                          symbol: stock.symbol,
                          name: stock.name,
                          ltp: stock.price,
                          side: 'BUY',
                        });
                      }}
                      className="px-1.5 py-0.5 rounded bg-[#00C087] hover:bg-[#00a875] text-white text-[10px] font-bold"
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenOrder({
                          symbol: stock.symbol,
                          name: stock.name,
                          ltp: stock.price,
                          side: 'SELL',
                        });
                      }}
                      className="px-1.5 py-0.5 rounded bg-[#FF5B6E] hover:bg-[#e64b5d] text-white text-[10px] font-bold"
                    >
                      S
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveStock(stock.symbol);
                      }}
                      title="Remove from watchlist"
                      className="p-1 rounded text-[#94A3B8] hover:text-[#FF5B6E] hover:bg-[#FF5B6E]/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right font-mono-num">
                    <div className="text-xs font-bold text-slate-900 dark:text-[#F1F5F9]">
                      {formatINR(stock.price)}
                    </div>
                    <div
                      className={`text-[10px] font-semibold ${
                        up ? 'text-[#00C087]' : 'text-[#FF5B6E]'
                      }`}
                    >
                      {up ? '+' : ''}
                      {stock.changePercent.toFixed(2)}%
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
