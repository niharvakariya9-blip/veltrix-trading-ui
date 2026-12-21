import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  Check,
  ChevronDown,
  Menu,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  User,
  Wallet,
} from 'lucide-react';
import type { Stock } from '../types/market';
import { formatINR } from '../utils/marketDataGenerators';
import { VeltrixLogo } from './VeltrixLogo';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  type: string;
}

interface HeaderProps {
  stocks: Stock[];
  watchlistSymbols: string[];
  selectedSymbol: string;
  onSelectStock: (symbol: string) => void;
  onToggleWatchlist: (symbol: string) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  liveSimEnabled: boolean;
  onToggleLiveSim: () => void;
  notifications: NotificationItem[];
  demoFunds: number;
  onOpenMobileMenu: () => void;
  onNavigate: (tab: 'portfolio' | 'settings') => void;
}

export const Header: React.FC<HeaderProps> = ({
  stocks,
  watchlistSymbols,
  selectedSymbol,
  onSelectStock,
  onToggleWatchlist,
  theme,
  onToggleTheme,
  liveSimEnabled,
  onToggleLiveSim,
  notifications,
  demoFunds,
  onOpenMobileMenu,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [unreadCount, setUnreadCount] = useState(notifications.length);
  const [istTime, setIstTime] = useState('11:42:43 IST');

  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const formatted = now.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
      setIstTime(`${formatted} IST`);
    };
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchFocused(true);
      } else if (e.key === 'Escape') {
        setSearchFocused(false);
        setShowNotifications(false);
        setShowProfile(false);
        inputRef.current?.blur();
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setShowProfile(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const filteredStocks = stocks.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      s.symbol.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.sector.toLowerCase().includes(q)
    );
  });

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-slate-200 dark:border-[#263449] bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md px-3 lg:px-5 flex items-center justify-between gap-3">
      {/* Left: Mobile menu + VELTRIX Logo */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-[#1C2940] transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <VeltrixLogo />
      </div>

      {/* Center: Global Stock Search */}
      <div ref={searchRef} className="relative flex-1 max-w-md">
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-colors ${
            searchFocused
              ? 'border-[#3B82F6] ring-2 ring-[#3B82F6]/20 bg-slate-50 dark:bg-[#1C2940]'
              : 'border-slate-200 dark:border-[#263449] bg-slate-100/80 dark:bg-[#151F32] hover:border-slate-300 dark:hover:border-[#3B82F6]/50'
          }`}
        >
          <Search className="w-4 h-4 text-[#94A3B8] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchFocused(true);
            }}
            placeholder="Search NSE stocks (RELIANCE, TCS, INFY...)"
            className="w-full bg-transparent text-xs sm:text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none"
          />
          <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono-num font-medium text-slate-500 dark:text-[#94A3B8] bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-[#263449] rounded">
            Ctrl K
          </kbd>
        </div>

        {searchFocused && (
          <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xl overflow-hidden z-50">
            <div className="px-3 py-2 border-b border-slate-100 dark:border-[#263449] flex items-center justify-between text-[11px] text-slate-500 dark:text-[#94A3B8]">
              <span>NSE Equity Universe ({filteredStocks.length})</span>
              <span>Click to load chart</span>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-[#263449]">
              {filteredStocks.length === 0 ? (
                <div className="p-4 text-center text-xs text-[#94A3B8]">
                  No stocks matching &ldquo;{query}&rdquo;
                </div>
              ) : (
                filteredStocks.slice(0, 10).map((s) => {
                  const inWl = watchlistSymbols.includes(s.symbol);
                  const up = s.change >= 0;
                  return (
                    <div
                      key={s.symbol}
                      onClick={() => {
                        onSelectStock(s.symbol);
                        setSearchFocused(false);
                        setQuery('');
                      }}
                      className={`px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        selectedSymbol === s.symbol
                          ? 'bg-[#3B82F6]/12'
                          : 'hover:bg-slate-50 dark:hover:bg-[#1C2940]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs text-slate-900 dark:text-[#F1F5F9]">
                            {s.symbol}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-[#1C2940] text-slate-500 dark:text-[#94A3B8] border border-transparent dark:border-[#263449]">
                            {s.exchange}
                          </span>
                          <span className="text-[10px] text-[#94A3B8] hidden sm:inline">
                            {s.sector}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] truncate">
                          {s.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right font-mono-num">
                          <div className="text-xs font-semibold text-slate-900 dark:text-[#F1F5F9]">
                            {formatINR(s.price)}
                          </div>
                          <div
                            className={`text-[11px] ${
                              up ? 'text-[#00C087]' : 'text-[#FF5B6E]'
                            }`}
                          >
                            {up ? '+' : ''}
                            {s.changePercent.toFixed(2)}%
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleWatchlist(s.symbol);
                          }}
                          title={inWl ? 'In Watchlist' : 'Add to Watchlist'}
                          className={`p-1.5 rounded-md border transition-colors ${
                            inWl
                              ? 'bg-[#00C087]/15 border-[#00C087]/35 text-[#00C087]'
                              : 'border-slate-200 dark:border-[#263449] text-[#94A3B8] hover:text-[#3B82F6] hover:border-[#3B82F6]/50'
                          }`}
                        >
                          {inWl ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right: Market Status, Notifications, Theme, Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Market Status Pill */}
        <button
          onClick={onToggleLiveSim}
          title="Click to toggle simulated market ticks"
          className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#263449] bg-slate-50 dark:bg-[#151F32] hover:border-[#3B82F6]/50 transition-colors"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              liveSimEnabled ? 'bg-[#00C087]' : 'bg-[#3B82F6]'
            }`}
          />
          <span className="text-[11px] font-semibold text-slate-700 dark:text-[#F1F5F9]">
            NSE {liveSimEnabled ? 'LIVE' : 'UI DEMO'}
          </span>
          <span className="text-[11px] font-mono-num text-[#94A3B8] border-l border-slate-200 dark:border-[#263449] pl-2">
            {istTime}
          </span>
        </button>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => {
              setShowNotifications((prev) => !prev);
              setUnreadCount(0);
            }}
            className="relative p-2 rounded-lg text-slate-600 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#1C2940] transition-colors"
            aria-label="Market Alerts"
          >
            <Bell className="w-4.5 h-4.5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF5B6E] ring-2 ring-white dark:ring-[#0B1120]" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xl overflow-hidden z-50">
              <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-[#263449] flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-[#F1F5F9] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#3B82F6]" /> Market Alerts (Dummy)
                </span>
                <span className="text-[10px] text-[#94A3B8]">Terminal Feed</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-[#263449] max-h-72 overflow-y-auto">
                {notifications.map((n) => (
                  <div key={n.id} className="p-3 hover:bg-slate-50 dark:hover:bg-[#1C2940] transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 dark:text-[#F1F5F9]">
                        {n.title}
                      </span>
                      <span className="text-[10px] text-[#94A3B8]">{n.time}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] mt-1 leading-relaxed">
                      {n.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="p-2 rounded-lg text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-[#1C2940] transition-colors"
          aria-label="Toggle color theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4.5 h-4.5 text-amber-400" />
          ) : (
            <Moon className="w-4.5 h-4.5 text-slate-700" />
          )}
        </button>

        {/* Profile UI */}
        <div ref={profileRef} className="relative">
          <button
            onClick={() => setShowProfile((prev) => !prev)}
            className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-lg border border-slate-200 dark:border-[#263449] bg-slate-50 dark:bg-[#151F32] hover:border-slate-300 dark:hover:border-[#3B82F6]/50 transition-colors"
          >
            <div className="w-6.5 h-6.5 rounded-md bg-[#3B82F6] text-white text-xs font-bold flex items-center justify-center">
              AM
            </div>
            <div className="hidden sm:flex flex-col items-start leading-none">
              <span className="text-xs font-semibold text-slate-800 dark:text-[#F1F5F9]">
                Aarav Mehta
              </span>
              <span className="text-[10px] font-mono-num text-[#94A3B8]">VX8492</span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] hidden sm:block" />
          </button>

          {showProfile && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-xl overflow-hidden z-50">
              <div className="p-3.5 border-b border-slate-100 dark:border-[#263449]">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#3B82F6] text-white font-bold text-sm flex items-center justify-center">
                    AM
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-[#F1F5F9]">
                      Aarav Mehta
                    </div>
                    <div className="text-[11px] text-[#94A3B8] font-mono-num">
                      Client ID: VX8492 • Demo Mode
                    </div>
                  </div>
                </div>
                <div className="mt-3 p-2 rounded-lg bg-slate-100 dark:bg-[#1C2940] border border-transparent dark:border-[#263449] flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 dark:text-[#94A3B8] flex items-center gap-1">
                    <Wallet className="w-3.5 h-3.5 text-[#00C087]" /> Demo Funds
                  </span>
                  <span className="text-xs font-mono-num font-semibold text-slate-900 dark:text-[#F1F5F9]">
                    {formatINR(demoFunds)}
                  </span>
                </div>
              </div>
              <div className="p-1.5 text-xs">
                <button
                  onClick={() => {
                    onNavigate('portfolio');
                    setShowProfile(false);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-left text-slate-700 dark:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#1C2940] flex items-center gap-2"
                >
                  <Activity className="w-3.5 h-3.5 text-[#3B82F6]" /> Portfolio & Funds
                </button>
                <button
                  onClick={() => {
                    onNavigate('settings');
                    setShowProfile(false);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-left text-slate-700 dark:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#1C2940] flex items-center gap-2"
                >
                  <User className="w-3.5 h-3.5 text-[#94A3B8]" /> Terminal Preferences
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
