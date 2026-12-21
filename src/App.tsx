import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import indicesJson from './data/indices.json';
import portfolioJson from './data/portfolioAndJournal.json';
import stocksJson from './data/stocks.json';
import { CandlestickChart } from './components/CandlestickChart';
import { Header } from './components/Header';
import { IndicesBar } from './components/IndicesBar';
import { MarketMoversPanel } from './components/MarketMoversPanel';
import { OptionsChainView } from './components/OptionsChainView';
import { OrderModal } from './components/OrderModal';
import {
  MarketOverviewView,
  PortfolioView,
  SettingsView,
  TradingJournalView,
} from './components/SecondaryViews';
import { Sidebar } from './components/Sidebar';
import { StockDetailsPanel } from './components/StockDetailsPanel';
import { StockScreenerView } from './components/StockScreenerView';
import { WatchlistPanel } from './components/WatchlistPanel';
import type {
  HoldingItem,
  JournalEntry,
  MarketIndex,
  NavTab,
  OrderTicketPayload,
  PositionItem,
  SectorPerformance,
  SimulatedOrder,
  Stock,
  WatchlistBucket,
} from './types/market';
import { formatINR } from './utils/marketDataGenerators';

const DEMO_STARTING_FUNDS = 100000;

const DEFAULT_WATCHLISTS: WatchlistBucket[] = [
  {
    id: 'wl-core',
    name: 'WL 1 • Core',
    symbols: [
      'RELIANCE',
      'TCS',
      'INFY',
      'HDFCBANK',
      'ICICIBANK',
      'SBIN',
      'ADANIENT',
      'TATAMOTORS',
      'BHARTIARTL',
      'LT',
    ],
  },
  {
    id: 'wl-bank',
    name: 'WL 2 • Banking',
    symbols: ['HDFCBANK', 'ICICIBANK', 'SBIN', 'AXISBANK', 'KOTAKBANK', 'BAJFINANCE'],
  },
  {
    id: 'wl-it',
    name: 'WL 3 • IT & Tech',
    symbols: ['TCS', 'INFY', 'WIPRO', 'BHARTIARTL'],
  },
  {
    id: 'wl-custom',
    name: 'WL 4 • Custom',
    symbols: ['SUNPHARMA', 'TITAN', 'ITC', 'MARUTI'],
  },
];

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [liveSimEnabled, setLiveSimEnabled] = useState(true);

  const [stocks, setStocks] = useState<Stock[]>(stocksJson as Stock[]);
  const [indices, setIndices] = useState<MarketIndex[]>(indicesJson.indices as MarketIndex[]);
  const [watchlists, setWatchlists] = useState<WatchlistBucket[]>(DEFAULT_WATCHLISTS);
  const [activeWatchlistId, setActiveWatchlistId] = useState<string>('wl-core');
  const [selectedSymbol, setSelectedSymbol] = useState<string>('RELIANCE');
  const [optionsUnderlying, setOptionsUnderlying] = useState<'NIFTY' | 'BANKNIFTY'>('NIFTY');

  const [demoFunds, setDemoFunds] = useState<number>(DEMO_STARTING_FUNDS);
  const [holdings, setHoldings] = useState<HoldingItem[]>(
    portfolioJson.holdings as HoldingItem[]
  );
  const [positions, setPositions] = useState<PositionItem[]>(
    portfolioJson.positions as PositionItem[]
  );

  const [orderModalPayload, setOrderModalPayload] = useState<OrderTicketPayload | null>(null);
  const [simulatedOrders, setSimulatedOrders] = useState<SimulatedOrder[]>([]);
  const [toastOrder, setToastOrder] = useState<SimulatedOrder | null>(null);

  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(
    portfolioJson.journal as JournalEntry[]
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    if (!liveSimEnabled) return;
    const timer = setInterval(() => {
      setStocks((prev) =>
        prev.map((s) => {
          if (Math.random() > 0.55) return s;
          const jitterPct = (Math.random() - 0.49) * 0.0018;
          const nextPrice = Number(Math.max(10, s.price * (1 + jitterPct)).toFixed(2));
          const nextChange = Number((nextPrice - s.prevClose).toFixed(2));
          const nextChangePct = Number(((nextChange / s.prevClose) * 100).toFixed(2));
          return {
            ...s,
            price: nextPrice,
            change: nextChange,
            changePercent: nextChangePct,
            dayHigh: Math.max(s.dayHigh, nextPrice),
            dayLow: Math.min(s.dayLow, nextPrice),
            volume: s.volume + Math.floor(Math.random() * 4500),
          };
        })
      );

      setIndices((prev) =>
        prev.map((idx) => {
          const jitterPct = (Math.random() - 0.49) * 0.0007;
          const nextPrice = Number((idx.price * (1 + jitterPct)).toFixed(2));
          const nextChange = Number((nextPrice - idx.prevClose).toFixed(2));
          const nextChangePct = Number(((nextChange / idx.prevClose) * 100).toFixed(2));
          return {
            ...idx,
            price: nextPrice,
            change: nextChange,
            changePercent: nextChangePct,
            high: Math.max(idx.high, nextPrice),
            low: Math.min(idx.low, nextPrice),
          };
        })
      );
    }, 2200);
    return () => clearInterval(timer);
  }, [liveSimEnabled]);

  const selectedStock = stocks.find((s) => s.symbol === selectedSymbol) ?? stocks[0];
  const activeWatchlistSymbols =
    watchlists.find((w) => w.id === activeWatchlistId)?.symbols ?? watchlists[0].symbols;

  const portfolioPnl =
    holdings.reduce((acc, h) => {
      const match = stocks.find((s) => s.symbol === h.symbol);
      const ltp = match ? match.price : h.ltp;
      return acc + (ltp - h.avgPrice) * h.qty;
    }, 0) +
    positions.reduce((acc, p) => {
      const match = stocks.find((s) => s.symbol === p.instrument);
      const ltp = match ? match.price : p.ltp;
      const diff = p.side === 'BUY' ? ltp - p.avgPrice : p.avgPrice - ltp;
      return acc + diff * p.qty;
    }, 0);

  const handleSelectStock = (symbol: string) => {
    setSelectedSymbol(symbol);
  };

  const handleAddToWatchlist = (symbol: string) => {
    setWatchlists((prev) =>
      prev.map((wl) =>
        wl.id === activeWatchlistId && !wl.symbols.includes(symbol)
          ? { ...wl, symbols: [symbol, ...wl.symbols] }
          : wl
      )
    );
  };

  const handleRemoveFromWatchlist = (symbol: string) => {
    setWatchlists((prev) =>
      prev.map((wl) =>
        wl.id === activeWatchlistId
          ? { ...wl, symbols: wl.symbols.filter((s) => s !== symbol) }
          : wl
      )
    );
  };

  const handleToggleWatchlist = (symbol: string) => {
    if (activeWatchlistSymbols.includes(symbol)) {
      handleRemoveFromWatchlist(symbol);
    } else {
      handleAddToWatchlist(symbol);
    }
  };

  const executeOrderFill = (order: SimulatedOrder) => {
    if (order.product === 'CNC') {
      const stockInfo = stocks.find((s) => s.symbol === order.symbol);
      setHoldings((prev) => {
        const existing = prev.find((h) => h.symbol === order.symbol);
        if (existing) {
          const newQty =
            order.side === 'BUY' ? existing.qty + order.qty : Math.max(0, existing.qty - order.qty);
          if (newQty === 0) return prev.filter((h) => h.symbol !== order.symbol);
          const avgPrice =
            order.side === 'BUY'
              ? (existing.avgPrice * existing.qty + order.price * order.qty) / newQty
              : existing.avgPrice;
          return prev.map((h) =>
            h.symbol === order.symbol ? { ...h, qty: newQty, avgPrice, ltp: order.price } : h
          );
        }
        if (order.side === 'SELL') return prev;
        return [
          ...prev,
          {
            symbol: order.symbol,
            name: stockInfo?.name ?? order.symbol,
            qty: order.qty,
            avgPrice: order.price,
            ltp: order.price,
            sector: stockInfo?.sector ?? 'Equities',
          },
        ];
      });
    } else {
      setPositions((prev) => [
        {
          id: order.id,
          instrument: order.symbol,
          product: 'MIS',
          side: order.side,
          qty: order.qty,
          avgPrice: order.price,
          ltp: order.price,
        },
        ...prev,
      ]);
    }
  };

  const handleSubmitOrder = (order: SimulatedOrder) => {
    setSimulatedOrders((prev) => [order, ...prev]);
    setDemoFunds((prev) => Math.max(0, Number((prev - order.marginUsed).toFixed(2))));

    if (order.status === 'EXECUTED') {
      executeOrderFill(order);
    }

    setToastOrder(order);
    setTimeout(() => {
      setToastOrder((curr) => (curr?.id === order.id ? null : curr));
    }, 4500);
  };

  const handleFillOpenOrder = (orderId: string) => {
    const target = simulatedOrders.find((o) => o.id === orderId && o.status === 'OPEN');
    if (!target) return;
    setSimulatedOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'EXECUTED' } : o))
    );
    executeOrderFill({ ...target, status: 'EXECUTED' });
  };

  const handleCancelOpenOrder = (orderId: string) => {
    const target = simulatedOrders.find((o) => o.id === orderId && o.status === 'OPEN');
    if (!target) return;
    setSimulatedOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'CANCELLED' } : o))
    );
    setDemoFunds((prev) => Number((prev + target.marginUsed).toFixed(2)));
  };

  const handleSquareOffPosition = (posId: string) => {
    const target = positions.find((p) => p.id === posId);
    if (!target) return;
    const match = stocks.find((s) => s.symbol === target.instrument);
    const ltp = match ? match.price : target.ltp;
    const diff = target.side === 'BUY' ? ltp - target.avgPrice : target.avgPrice - ltp;
    const pnl = diff * target.qty;
    const releasedMargin = (target.avgPrice * target.qty) / (target.product === 'MIS' ? 5 : 1);

    setPositions((prev) => prev.filter((p) => p.id !== posId));
    setDemoFunds((prev) => Math.max(0, Number((prev + releasedMargin + pnl).toFixed(2))));
  };

  const handleResetPortfolio = () => {
    setDemoFunds(DEMO_STARTING_FUNDS);
    setHoldings([]);
    setPositions([]);
    setSimulatedOrders([]);
  };

  const handleResetDemo = () => {
    setStocks(stocksJson as Stock[]);
    setIndices(indicesJson.indices as MarketIndex[]);
    setWatchlists(DEFAULT_WATCHLISTS);
    setActiveWatchlistId('wl-core');
    setSelectedSymbol('RELIANCE');
    handleResetPortfolio();
    setJournalEntries(portfolioJson.journal as JournalEntry[]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-[#0B1120] text-slate-900 dark:text-[#F1F5F9] transition-colors">
      {/* Sticky Top Header */}
      <Header
        stocks={stocks}
        watchlistSymbols={activeWatchlistSymbols}
        selectedSymbol={selectedSymbol}
        onSelectStock={handleSelectStock}
        onToggleWatchlist={handleToggleWatchlist}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        liveSimEnabled={liveSimEnabled}
        onToggleLiveSim={() => setLiveSimEnabled((v) => !v)}
        notifications={indicesJson.notifications}
        demoFunds={demoFunds}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onNavigate={(tab) => setActiveTab(tab)}
      />

      {/* Body: Left Sidebar + Main Workspace */}
      <div className="flex flex-1 min-w-0">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-5 space-y-4 overflow-x-hidden">
          {activeTab === 'dashboard' && (
            <>
              <IndicesBar
                indices={indices}
                marketBreadth={indicesJson.marketBreadth}
                demoFunds={demoFunds}
                portfolioPnl={portfolioPnl}
                liveSimEnabled={liveSimEnabled}
                onSelectIndexForOptions={(idxName) => {
                  setOptionsUnderlying(idxName);
                  setActiveTab('options');
                }}
              />

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                <div className="xl:col-span-8 space-y-4 min-w-0">
                  <CandlestickChart
                    stock={selectedStock}
                    allStocks={stocks}
                    liveSimEnabled={liveSimEnabled}
                    onToggleLiveSim={() => setLiveSimEnabled((v) => !v)}
                    onSelectStock={handleSelectStock}
                    onOpenOrder={setOrderModalPayload}
                  />

                  <MarketMoversPanel
                    stocks={stocks}
                    sectors={indicesJson.sectors as SectorPerformance[]}
                    marketBreadth={indicesJson.marketBreadth}
                    selectedSymbol={selectedSymbol}
                    onSelectStock={handleSelectStock}
                    onOpenOverviewTab={() => setActiveTab('overview')}
                  />
                </div>

                <div className="xl:col-span-4 space-y-4 min-w-0">
                  <WatchlistPanel
                    allStocks={stocks}
                    watchlists={watchlists}
                    activeWatchlistId={activeWatchlistId}
                    onSelectWatchlistTab={setActiveWatchlistId}
                    selectedSymbol={selectedSymbol}
                    onSelectStock={handleSelectStock}
                    onAddStock={handleAddToWatchlist}
                    onRemoveStock={handleRemoveFromWatchlist}
                    onOpenOrder={setOrderModalPayload}
                  />

                  <StockDetailsPanel
                    stock={selectedStock}
                    onOpenOrder={setOrderModalPayload}
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'charts' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              <div className="xl:col-span-9 min-w-0">
                <CandlestickChart
                  stock={selectedStock}
                  allStocks={stocks}
                  liveSimEnabled={liveSimEnabled}
                  onToggleLiveSim={() => setLiveSimEnabled((v) => !v)}
                  onSelectStock={handleSelectStock}
                  onOpenOrder={setOrderModalPayload}
                  expanded
                />
              </div>
              <div className="xl:col-span-3 space-y-4 min-w-0">
                <WatchlistPanel
                  allStocks={stocks}
                  watchlists={watchlists}
                  activeWatchlistId={activeWatchlistId}
                  onSelectWatchlistTab={setActiveWatchlistId}
                  selectedSymbol={selectedSymbol}
                  onSelectStock={handleSelectStock}
                  onAddStock={handleAddToWatchlist}
                  onRemoveStock={handleRemoveFromWatchlist}
                  onOpenOrder={setOrderModalPayload}
                />
                <StockDetailsPanel stock={selectedStock} onOpenOrder={setOrderModalPayload} />
              </div>
            </div>
          )}

          {activeTab === 'screener' && (
            <StockScreenerView
              stocks={stocks}
              watchlistSymbols={activeWatchlistSymbols}
              onToggleWatchlist={handleToggleWatchlist}
              onOpenChart={(symbol) => {
                setSelectedSymbol(symbol);
                setActiveTab('charts');
              }}
              onOpenOrder={setOrderModalPayload}
            />
          )}

          {activeTab === 'watchlist' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-7 min-w-0">
                <WatchlistPanel
                  allStocks={stocks}
                  watchlists={watchlists}
                  activeWatchlistId={activeWatchlistId}
                  onSelectWatchlistTab={setActiveWatchlistId}
                  selectedSymbol={selectedSymbol}
                  onSelectStock={handleSelectStock}
                  onAddStock={handleAddToWatchlist}
                  onRemoveStock={handleRemoveFromWatchlist}
                  onOpenOrder={setOrderModalPayload}
                  fullView
                />
              </div>
              <div className="lg:col-span-5 min-w-0">
                <StockDetailsPanel stock={selectedStock} onOpenOrder={setOrderModalPayload} />
              </div>
            </div>
          )}

          {activeTab === 'options' && (
            <OptionsChainView
              key={optionsUnderlying}
              defaultUnderlying={optionsUnderlying}
              onOpenOrder={setOrderModalPayload}
            />
          )}

          {activeTab === 'overview' && (
            <MarketOverviewView
              indices={indices}
              sectors={indicesJson.sectors as SectorPerformance[]}
              stocks={stocks}
              marketBreadth={indicesJson.marketBreadth}
              onSelectStock={(symbol) => {
                setSelectedSymbol(symbol);
                setActiveTab('dashboard');
              }}
            />
          )}

          {activeTab === 'portfolio' && (
            <PortfolioView
              holdings={holdings}
              positions={positions}
              simulatedOrders={simulatedOrders}
              stocks={stocks}
              demoFunds={demoFunds}
              onResetPortfolio={handleResetPortfolio}
              onFillOrder={handleFillOpenOrder}
              onCancelOrder={handleCancelOpenOrder}
              onSquareOffPosition={handleSquareOffPosition}
              onSelectStock={(symbol) => {
                setSelectedSymbol(symbol);
                setActiveTab('dashboard');
              }}
            />
          )}

          {activeTab === 'journal' && (
            <TradingJournalView
              entries={journalEntries}
              onAddEntry={(entry) => setJournalEntries((prev) => [entry, ...prev])}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              theme={theme}
              onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              liveSimEnabled={liveSimEnabled}
              onToggleLiveSim={() => setLiveSimEnabled((v) => !v)}
              onResetDemo={handleResetDemo}
            />
          )}
        </main>
      </div>

      {/* UI-Only Buy/Sell Order System Modal */}
      <OrderModal
        payload={orderModalPayload}
        demoFunds={demoFunds}
        onClose={() => setOrderModalPayload(null)}
        onSubmitOrder={handleSubmitOrder}
      />

      {/* Simulated Order Confirmation Toast */}
      {toastOrder && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-xl border border-[#263449] bg-white dark:bg-[#151F32] shadow-xl p-3.5 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#00C087] shrink-0 mt-0.5" />
          <div className="flex-1 text-xs">
            <div className="font-bold text-slate-900 dark:text-[#F1F5F9]">
              Demo {toastOrder.side} Order ({toastOrder.status})
            </div>
            <div className="text-slate-500 dark:text-[#94A3B8] mt-0.5 font-mono-num">
              {toastOrder.symbol} • Qty {toastOrder.qty} @ {formatINR(toastOrder.price)} (
              {toastOrder.product} • {toastOrder.orderType})
            </div>
            <div className="text-[10px] text-[#3B82F6] mt-1">
              Check Portfolio → Demo Order Book
            </div>
          </div>
          <button
            onClick={() => setToastOrder(null)}
            className="text-slate-400 hover:text-[#F1F5F9]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
