import React from 'react';
import { ShieldCheck, Activity, RefreshCw, Cpu, Layers } from 'lucide-react';
import { User, AwsAccountType } from '../types';
import { ACCOUNTS_CONFIG } from './AccountSelectorBar';

interface OverviewHeaderBarProps {
  user?: User;
  account?: AwsAccountType;
  activeAccount?: AwsAccountType;
  servicesCount?: number;
  totalSpend?: number;
  anomalyCount: number;
  lastSyncTime?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export const OverviewHeaderBar: React.FC<OverviewHeaderBarProps> = ({
  user,
  account,
  activeAccount,
  servicesCount,
  totalSpend,
  anomalyCount,
  lastSyncTime = 'Just now',
  onRefresh,
  isRefreshing = false,
}) => {
  const currentAccount = account || activeAccount || 'all';
  const accountMeta = ACCOUNTS_CONFIG[currentAccount] || ACCOUNTS_CONFIG.all;
  const userName = user?.full_name || 'Cloud Admin';

  return (
    <div className="bg-slate-50 border-b border-slate-200 py-3 px-4 sm:px-6 lg:px-8" id="dashboard-overview-bar">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        {/* Left: Overview identity & status */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-slate-800 text-sm">Welcome, {userName}</span>
            <span className="text-slate-400">•</span>
            <span className="text-slate-600 font-medium">AWS Cost Dashboard</span>
          </div>

          <div className="flex items-center space-x-1.5 px-2 py-0.5 rounded bg-emerald-100/80 text-emerald-800 font-semibold border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Telemetry Active</span>
          </div>

          <span className="text-slate-500 hidden md:inline">
            Scope: <span className="font-semibold text-slate-700">{accountMeta.label}</span>
          </span>

          <span className="text-slate-400 hidden lg:inline">•</span>

          <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-200/80 text-slate-700 font-mono text-[11px] font-semibold border border-slate-300 hidden lg:inline-flex">
            Dataset: Cloud Budget
          </span>
        </div>

        {/* Right: Metrics pills and Refresh button */}
        <div className="flex items-center space-x-3 text-slate-600">
          <div className="flex items-center space-x-1">
            <Activity className="w-3.5 h-3.5 text-[#FF9900]" />
            <span>
              Anomalies: <strong className={anomalyCount > 0 ? 'text-red-600' : 'text-emerald-600'}>{anomalyCount}</strong>
            </span>
          </div>

          <div className="text-slate-400 hidden sm:inline">•</div>

          <span className="text-slate-500 hidden sm:inline">
            Synced: <span className="font-medium text-slate-700">{lastSyncTime}</span>
          </span>

          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              id="overview-refresh-btn"
              title="Refresh AWS Cloud Cost Metrics"
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin text-[#FF9900]' : 'text-slate-500'}`} />
              <span>Sync</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
