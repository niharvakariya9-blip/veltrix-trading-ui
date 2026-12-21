import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Wallet, X } from 'lucide-react';
import type { OrderTicketPayload, SimulatedOrder } from '../types/market';
import { formatINR } from '../utils/marketDataGenerators';

interface OrderModalProps {
  payload: OrderTicketPayload | null;
  demoFunds: number;
  onClose: () => void;
  onSubmitOrder: (order: SimulatedOrder) => void;
}

export const OrderModal: React.FC<OrderModalProps> = ({
  payload,
  demoFunds,
  onClose,
  onSubmitOrder,
}) => {
  const [side, setSide] = useState<'BUY' | 'SELL'>(payload?.side ?? 'BUY');
  const [product, setProduct] = useState<'CNC' | 'MIS'>('MIS');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT' | 'SL'>('MARKET');
  const [qty, setQty] = useState<number>(payload?.lotSize ?? 10);
  const [limitPrice, setLimitPrice] = useState<string>(payload ? payload.ltp.toFixed(2) : '0');
  const [triggerPrice, setTriggerPrice] = useState<string>(payload ? payload.ltp.toFixed(2) : '0');

  React.useEffect(() => {
    if (payload) {
      setSide(payload.side);
      setQty(payload.lotSize ?? 10);
      setLimitPrice(payload.ltp.toFixed(2));
      setTriggerPrice(payload.ltp.toFixed(2));
      setOrderType('MARKET');
    }
  }, [payload]);

  if (!payload) return null;

  const execPrice = orderType === 'MARKET' ? payload.ltp : Number(limitPrice) || payload.ltp;
  const leverage = product === 'MIS' ? 5 : 1;
  const grossValue = execPrice * Math.max(1, qty);
  const marginRequired = Number((grossValue / leverage).toFixed(2));
  const isBuy = side === 'BUY';
  const insufficientFunds = marginRequired > demoFunds;

  const qtyPresets = payload.lotSize
    ? [payload.lotSize, payload.lotSize * 2, payload.lotSize * 4, payload.lotSize * 8]
    : [1, 5, 10, 25, 50];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (insufficientFunds) return;

    const status = orderType === 'MARKET' ? 'EXECUTED' : 'OPEN';
    onSubmitOrder({
      id: `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
      symbol: payload.symbol,
      side,
      qty: Math.max(1, qty),
      price: Number(execPrice.toFixed(2)),
      triggerPrice: orderType === 'SL' ? Number(triggerPrice) || execPrice : undefined,
      orderType,
      product,
      status,
      marginUsed: marginRequired,
      timestamp: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#263449] bg-white dark:bg-[#151F32] shadow-2xl overflow-hidden">
        {/* Header */}
        <div
          className={`px-5 py-3.5 flex items-center justify-between text-white border-b border-black/10 ${
            isBuy ? 'bg-[#00C087]' : 'bg-[#FF5B6E]'
          }`}
        >
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-wide">
                {side} {payload.symbol}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/15 font-medium">
                NSE
              </span>
            </div>
            <div className="text-[11px] text-white/90 font-mono-num mt-0.5">
              LTP {formatINR(payload.ltp)} • {payload.name}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-black/15 transition-colors"
            aria-label="Close order modal"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {/* Buy / Sell Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100 dark:bg-[#1C2940] border border-transparent dark:border-[#263449]">
            <button
              type="button"
              onClick={() => setSide('BUY')}
              className={`py-1.5 rounded-md text-xs font-bold transition-colors ${
                isBuy
                  ? 'bg-[#00C087] text-white shadow-xs'
                  : 'text-slate-500 dark:text-[#94A3B8] hover:text-slate-800 dark:hover:text-[#F1F5F9]'
              }`}
            >
              BUY
            </button>
            <button
              type="button"
              onClick={() => setSide('SELL')}
              className={`py-1.5 rounded-md text-xs font-bold transition-colors ${
                !isBuy
                  ? 'bg-[#FF5B6E] text-white shadow-xs'
                  : 'text-slate-500 dark:text-[#94A3B8] hover:text-slate-800 dark:hover:text-[#F1F5F9]'
              }`}
            >
              SELL
            </button>
          </div>

          {/* Product Type */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-[#94A3B8] mb-1.5">
              Product Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['MIS', 'CNC'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProduct(p)}
                  className={`py-2 px-3 rounded-lg border text-left transition-colors ${
                    product === p
                      ? 'border-[#3B82F6] bg-[#3B82F6]/12 text-[#3B82F6]'
                      : 'border-slate-200 dark:border-[#263449] bg-slate-50 dark:bg-[#1C2940]/60 text-slate-600 dark:text-[#94A3B8]'
                  }`}
                >
                  <div className="text-xs font-bold">{p}</div>
                  <div className="text-[10px] opacity-80">
                    {p === 'MIS' ? 'Intraday • 5x Margin' : 'Delivery • Long-term'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Qty & Order Price */}
          <div className={`grid gap-2.5 ${orderType === 'SL' ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-[#94A3B8] mb-1">
                Quantity {payload.lotSize ? `(Lot: ${payload.lotSize})` : ''}
              </label>
              <input
                type="number"
                min={1}
                step={payload.lotSize ?? 1}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#263449] bg-slate-50 dark:bg-[#1C2940] text-sm font-mono-num text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-[#94A3B8] mb-1">
                {orderType === 'MARKET' ? 'Market Price' : 'Limit Price (₹)'}
              </label>
              <input
                type="number"
                step="0.05"
                disabled={orderType === 'MARKET'}
                value={orderType === 'MARKET' ? payload.ltp.toFixed(2) : limitPrice}
                onChange={(e) => setLimitPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#263449] bg-slate-50 dark:bg-[#1C2940] text-sm font-mono-num text-slate-900 dark:text-[#F1F5F9] disabled:opacity-60 focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
            {orderType === 'SL' && (
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-[#94A3B8] mb-1">
                  Trigger (₹)
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={triggerPrice}
                  onChange={(e) => setTriggerPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#263449] bg-slate-50 dark:bg-[#1C2940] text-sm font-mono-num text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                />
              </div>
            )}
          </div>

          {/* Quick Qty Presets & Order Type */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {qtyPresets.map((presetQty) => (
                <button
                  key={presetQty}
                  type="button"
                  onClick={() => setQty(presetQty)}
                  className={`px-2 py-1 rounded text-[10px] font-mono-num font-semibold border transition-colors ${
                    qty === presetQty
                      ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#3B82F6]'
                      : 'border-slate-200 dark:border-[#263449] text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {presetQty}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              {(['MARKET', 'LIMIT', 'SL'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setOrderType(t)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                    orderType === t
                      ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#3B82F6]'
                      : 'border-slate-200 dark:border-[#263449] text-slate-500 dark:text-[#94A3B8]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Margin Summary */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1C2940] border border-slate-200 dark:border-[#263449] space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-[#94A3B8] flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-[#00C087]" /> Available Dummy Funds
              </span>
              <span className="font-mono-num font-semibold text-slate-900 dark:text-[#F1F5F9]">
                {formatINR(demoFunds)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-[#94A3B8]">Est. Order Value</span>
              <span className="font-mono-num font-semibold text-slate-900 dark:text-[#F1F5F9]">
                {formatINR(grossValue)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-[#94A3B8]">Margin Required</span>
              <span
                className={`font-mono-num font-bold ${
                  insufficientFunds ? 'text-[#FF5B6E]' : 'text-[#3B82F6]'
                }`}
              >
                {formatINR(marginRequired)}
              </span>
            </div>
          </div>

          {insufficientFunds ? (
            <div className="flex items-start gap-2 text-[11px] text-[#FF5B6E] bg-[#FF5B6E]/10 border border-[#FF5B6E]/30 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Insufficient Dummy Funds! Reduce quantity or reset Portfolio funds back to
                ₹1,00,000.
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-2 text-[11px] text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Frontend Demo Order System: No real broker connected. Updates dummy portfolio only.
              </span>
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-slate-200 dark:border-[#263449] text-xs font-semibold text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-[#1C2940]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={insufficientFunds}
              className={`flex-1 py-2.5 rounded-lg text-xs font-bold text-white shadow-sm flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                isBuy
                  ? 'bg-[#00C087] hover:bg-[#00a875]'
                  : 'bg-[#FF5B6E] hover:bg-[#e64b5d]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {orderType === 'MARKET' ? `Place ${side} Order` : `Place ${orderType} ${side}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
