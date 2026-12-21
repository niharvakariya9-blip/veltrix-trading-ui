import React from 'react';
import {
  BookOpen,
  Briefcase,
  CandlestickChart,
  ChevronLeft,
  ChevronRight,
  Globe2,
  Layers,
  LayoutDashboard,
  ListChecks,
  Settings,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { NavTab } from '../types/market';
import { VeltrixLogo } from './VeltrixLogo';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'charts', label: 'Charts', icon: CandlestickChart },
  { id: 'screener', label: 'Stock Screener', icon: SlidersHorizontal },
  { id: 'watchlist', label: 'Watchlist', icon: ListChecks },
  { id: 'options', label: 'Options Chain', icon: Layers, badge: 'F&O' },
  { id: 'overview', label: 'Market Overview', icon: Globe2 },
  { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
  { id: 'journal', label: 'Trading Journal', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const renderNavContent = (isMobile = false) => (
    <div className="flex flex-col h-full justify-between py-3 px-2.5">
      <div className="space-y-1">
        {isMobile && (
          <div className="flex items-center justify-between px-2 pb-3 mb-2 border-b border-slate-200 dark:border-[#263449]">
            <VeltrixLogo />
            <button
              onClick={onCloseMobile}
              className="p-1 rounded-md text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectTab(item.id);
                if (isMobile) onCloseMobile();
              }}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`w-full flex items-center ${
                collapsed && !isMobile ? 'justify-center px-2' : 'justify-between px-3'
              } py-2.5 rounded-lg text-xs font-medium transition-colors group ${
                active
                  ? 'bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/35 shadow-xs'
                  : 'text-slate-600 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#1C2940] border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    active
                      ? 'text-[#3B82F6]'
                      : 'text-slate-500 dark:text-[#94A3B8] group-hover:text-slate-700 dark:group-hover:text-[#F1F5F9]'
                  }`}
                />
                {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
              </div>
              {(!collapsed || isMobile) && item.badge && (
                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/25">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-[#263449]">
        {(!collapsed || isMobile) && (
          <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-[#151F32] border border-slate-200 dark:border-[#263449]">
            <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600 dark:text-[#F1F5F9]">
              <span>MIDNIGHT PRO</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#00C087]" />
            </div>
            <p className="text-[10px] text-slate-500 dark:text-[#94A3B8] mt-1 leading-snug">
              Simulated NSE/BSE market data. UI prototype only.
            </p>
          </div>
        )}

        {!isMobile && (
          <button
            onClick={onToggleCollapse}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs text-[#94A3B8] hover:text-slate-800 dark:hover:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#1C2940] transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span>Collapse</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-slate-200 dark:border-[#263449] bg-white dark:bg-[#0B1120] transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-56'
        }`}
      >
        <div className="sticky top-14 h-[calc(100vh-3.5rem)]">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative w-64 max-w-[80vw] h-full bg-white dark:bg-[#0B1120] border-r border-slate-200 dark:border-[#263449] z-10">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  );
};
