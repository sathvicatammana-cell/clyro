import React, { useState, useEffect } from 'react';
import { Tag, AlertTriangle, RefreshCw, BellRing, ArrowUpRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { api } from '../services/api';
import { PriceMonitorItem } from '../types';

interface PriceMonitorSectionProps {
  onAlertGenerated?: () => void;
}

export const PriceMonitorSection: React.FC<PriceMonitorSectionProps> = ({ onAlertGenerated }) => {
  const [prices, setPrices] = useState<PriceMonitorItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [threshold, setThreshold] = useState<number>(10);
  const [activeAlert, setActiveAlert] = useState<any | null>(null);
  const [lastCheckTime, setLastCheckTime] = useState<string>('Just now');

  const thresholdOptions = [5, 10, 15, 20];

  useEffect(() => {
    loadPrices();
  }, []);

  const loadPrices = async () => {
    try {
      setLoading(true);
      const data = await api.getPrices();
      const list = Array.isArray(data) ? data : [];
      setPrices(list);
      // If EC2 or any item exceeds threshold, set activeAlert
      const surge = list.find((p) => p.change_pct >= threshold);
      if (surge) {
        setActiveAlert(surge);
      }
    } catch {
      setPrices([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRunCheck = async () => {
    try {
      setChecking(true);
      const result = await api.checkPriceThreshold(threshold);
      setLastCheckTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      if (result.triggered_count > 0 && result.alerts_generated.length > 0) {
        setActiveAlert(result.alerts_generated[0]);
        if (onAlertGenerated) onAlertGenerated();
      }
    } catch {
      // ignore
    } finally {
      setChecking(false);
    }
  };

  const [showFullCatalog, setShowFullCatalog] = useState(false);

  return (
    <div
      className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm overflow-hidden"
      id="aws-price-monitor-section"
    >
      {/* Editorial Bar Header */}
      <div className="flex items-center gap-3 mb-2.5 px-1.5">
        <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500" id="price-monitor-title">
          AWS Price Monitor
        </h3>
        <span className="text-[10px] text-slate-400 ml-auto hidden sm:inline">
          Last Checked: {lastCheckTime}
        </span>
        <div className="flex items-center space-x-1.5 ml-2">
          <button
            id="check-aws-pricing-btn"
            onClick={handleRunCheck}
            disabled={checking}
            className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center gap-1 border border-slate-200"
          >
            <RefreshCw className={`w-2.5 h-2.5 ${checking ? 'animate-spin' : ''}`} />
            <span>Check</span>
          </button>
          <button
            onClick={() => setShowFullCatalog(!showFullCatalog)}
            className="text-[10px] font-bold text-slate-600 hover:text-slate-900 px-1.5 py-0.5 underline"
          >
            {showFullCatalog ? 'Hide Table' : 'Details'}
          </button>
        </div>
      </div>

      {/* Horizontal Editorial Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 px-1">
        {(prices || []).slice(0, 3).map((item) => {
          const isAlert = item.change_pct >= threshold;
          const isIncrease = item.change_pct > 0;

          return (
            <div
              key={item.id}
              className="flex flex-col bg-slate-50 p-2.5 rounded border border-slate-200/80"
            >
              <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] font-bold text-slate-500 truncate">
                  {item.service_name} ({item.region})
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  ₹{item.current_price}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold ${
                    isIncrease ? (isAlert ? 'text-red-600' : 'text-amber-600') : 'text-green-600'
                  }`}
                >
                  {isIncrease ? `+${item.change_pct}% Increase` : '0% Change'}
                </span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded font-bold uppercase ${
                    isAlert
                      ? 'bg-red-100 text-red-700'
                      : isIncrease
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-green-100 text-green-700'
                  }`}
                >
                  {isAlert ? 'Alert' : isIncrease ? 'Adjusted' : 'Stable'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Expandable Full Catalog & Threshold Settings */}
      {showFullCatalog && (
        <div className="mt-4 pt-3 border-t border-slate-200 space-y-3 px-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center space-x-2">
              <span className="text-slate-500 font-semibold">Alert Threshold:</span>
              <div className="flex items-center space-x-1">
                {thresholdOptions.map((th) => (
                  <button
                    key={th}
                    onClick={() => setThreshold(th)}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      threshold === th
                        ? 'bg-[#131921] text-[#FF9900]'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {th}%
                  </button>
                ))}
              </div>
            </div>
            <span className="text-[11px] text-slate-400">
              Unit prices from official AWS pricing APIs
            </span>
          </div>

          <div className="overflow-x-auto rounded border border-slate-200">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-semibold uppercase text-slate-500">
                  <th className="p-2">Service</th>
                  <th className="p-2">Region</th>
                  <th className="p-2 text-right">Previous</th>
                  <th className="p-2 text-right">Current</th>
                  <th className="p-2 text-right">Change</th>
                  <th className="p-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11px]">
                {(prices || []).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="p-2 font-semibold text-slate-900">{item.service_name}</td>
                    <td className="p-2 text-slate-500">{item.region}</td>
                    <td className="p-2 text-right text-slate-600">₹{item.previous_price}</td>
                    <td className="p-2 text-right font-bold text-slate-900">₹{item.current_price}</td>
                    <td className="p-2 text-right font-bold">
                      <span className={item.change_pct > 0 ? 'text-red-600' : 'text-green-600'}>
                        {item.change_pct > 0 ? `+${item.change_pct}%` : '0%'}
                      </span>
                    </td>
                    <td className="p-2 text-right">
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                          item.change_pct >= threshold
                            ? 'bg-red-100 text-red-700'
                            : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {item.change_pct >= threshold ? 'Alert' : 'Stable'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
