export type NavTab =
  | 'dashboard'
  | 'charts'
  | 'screener'
  | 'watchlist'
  | 'options'
  | 'overview'
  | 'portfolio'
  | 'journal'
  | 'settings';

export type Timeframe = '1m' | '5m' | '15m' | '30m' | '1H' | '1D' | '1W';

export type IndicatorId = 'EMA9' | 'EMA' | 'SMA' | 'BB' | 'VWAP' | 'RSI' | 'MACD';

export type ChartStyle = 'candles' | 'line' | 'area';

export type DrawingTool =
  | 'crosshair'
  | 'trendline'
  | 'ray'
  | 'hline'
  | 'vline'
  | 'fib'
  | 'rect'
  | 'measure'
  | 'text';

export interface MarketIndex {
  id: string;
  name: string;
  exchange: 'NSE' | 'BSE';
  price: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  prevClose: number;
  sparkline: number[];
}

export interface Stock {
  symbol: string;
  name: string;
  exchange: 'NSE' | 'BSE';
  sector: string;
  price: number;
  change: number;
  changePercent: number;
  open: number;
  prevClose: number;
  dayHigh: number;
  dayLow: number;
  week52High: number;
  week52Low: number;
  volume: number; // shares
  avgVolume: number;
  marketCapCr: number; // in ₹ Crores
  peRatio: number;
  pbRatio: number;
  divYield: number;
  overview: string;
  sparkline: number[];
  watchlistGroups: string[];
}

export interface Candle {
  time: number; // unix timestamp seconds
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface OptionLeg {
  oi: number; // in contracts / lakhs display
  oiChange: number;
  volume: number;
  iv: number;
  ltp: number;
  ltpChange: number;
}

export interface OptionStrikeRow {
  strike: number;
  call: OptionLeg;
  put: OptionLeg;
}

export interface SectorPerformance {
  name: string;
  indexValue: number;
  changePercent: number;
  advances: number;
  declines: number;
  topStock: string;
}

export interface HoldingItem {
  symbol: string;
  name: string;
  qty: number;
  avgPrice: number;
  ltp: number;
  sector: string;
}

export interface PositionItem {
  id: string;
  instrument: string;
  product: 'MIS' | 'NRML' | 'CNC';
  side: 'BUY' | 'SELL';
  qty: number;
  avgPrice: number;
  ltp: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  symbol: string;
  setup: string;
  side: 'LONG' | 'SHORT';
  entry: number;
  exit: number;
  qty: number;
  pnl: number;
  rMultiple: number;
  emotion: 'Disciplined' | 'FOMO' | 'Patient' | 'Impulsive';
  notes: string;
}

export interface OrderTicketPayload {
  symbol: string;
  name: string;
  ltp: number;
  side: 'BUY' | 'SELL';
  instrumentType?: 'EQUITY' | 'OPTION';
  lotSize?: number;
}

export interface SimulatedOrder {
  id: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  qty: number;
  price: number;
  triggerPrice?: number;
  orderType: 'MARKET' | 'LIMIT' | 'SL';
  product: 'CNC' | 'MIS';
  status: 'EXECUTED' | 'OPEN' | 'CANCELLED';
  marginUsed: number;
  timestamp: string;
}

export interface WatchlistBucket {
  id: string;
  name: string;
  symbols: string[];
}
