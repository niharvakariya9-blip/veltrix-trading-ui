# VELTRIX — Indian Stock Market Trading Terminal UI

**Tagline:** `TRADE • ANALYZE • GROW`

Modern, institutional-grade Indian Stock Market Trading Platform frontend prototype built with **React + TypeScript + Tailwind CSS + Vite**.

> **Note:** Phase 1 is strictly a frontend UI prototype using local dummy/simulated market data (`src/data/`). No live broker API, backend, or real order execution is connected yet.

## Features
- **Midnight Pro Theme:** Dark institutional terminal (`#0B1120` / `#151F32` / `#1C2940`) with Light Mode toggle.
- **Dashboard:** NIFTY 50, BANK NIFTY, SENSEX cards, Market Pulse & Day P&L, Top Gainers / Top Losers / Most Active, Sector Snapshot.
- **Live Stock Charts:** Candlestick, Line, and Area styles, `1m`–`1W` timeframes, Volume histogram, Live Chart tick toggle.
- **Technical Indicators & Drawing Tools:** `EMA 9`, `EMA 20`, `SMA 50`, `BB (20,2)`, `VWAP`, `RSI 14`, `MACD (12,26,9)`, plus Trendline, Extended Ray, H-Line, V-Line, Fib Retracement, Demand/Supply Zone, Measure, and Chart Notes.
- **Stock Screener:** Multi-filter NSE screener with presets, sector/price/P/E filters, and sortable metrics.
- **Multi-Tab Watchlist System:** 4 editable watchlists (`WL 1 • Core`, `WL 2 • Banking`, `WL 3 • IT & Tech`, `WL 4 • Custom`) with search, add/remove, and sorting.
- **Options Chain:** NIFTY & BANKNIFTY selector, expiry selector, CALL/PUT OI, Chg in OI, Volume, IV, LTP, and ITM/OTM/ATM highlighting.
- **Portfolio & Demo Order System:** ₹1,00,000 starting dummy funds, MIS/CNC + Market/Limit/SL order preview, Order Book (Fill/Cancel), Positions, and Reset Portfolio.
- **Trading Journal & Market Overview:** Trade log with R-multiple tracking, sectoral heatmap, and global cues.

## Local Setup

```bash
npm install
npm run dev
```

On Windows PowerShell (if script execution policy blocks `npm`):
```powershell
npm.cmd install
npm.cmd run dev
```

## Production Build & Future Deployment (Vercel / Netlify)

```bash
npm run build
```

Deploy the repository directly to **Vercel** or **Netlify** with:
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
