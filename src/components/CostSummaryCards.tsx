import React from 'react';
import { TrendingUp, AlertTriangle, ArrowUpRight, DollarSign } from 'lucide-react';
import { CostSummary } from '../types';

interface CostSummaryCardsProps {
  summary: CostSummary;
}

export const CostSummaryCards: React.FC<CostSummaryCardsProps> = ({ summary }) => {
  const isIncrease = summary.total_increase > 0;
  const isHighIncrease = summary.percentage_increase >= 20;

  return (
    <div className="grid grid-cols-2 gap-4 shrink-0" id="total-cost-calculation-container">
      {/* 1 & 2. Sum Current Cost & Increase */}
      <div
        className="bg-slate-50 p-4 border border-slate-200 rounded-lg shadow-xs"
        id="card-sum-current-cost"
      >
        <p className="text-[10px] uppercase font-bold text-slate-500 mb-1 tracking-wider">
          Sum Current Cost
        </p>
        <p className="text-2xl font-bold text-[#131921]">
          {summary.currency || '₹'}{(summary.sum_current ?? 0).toLocaleString('en-IN')}
        </p>
        <p className={`text-xs font-semibold mt-1 ${isIncrease ? 'text-red-600' : 'text-green-600'}`}>
          {isIncrease ? '+' : ''}{summary.currency || '₹'}{(summary.total_increase ?? 0).toLocaleString('en-IN')} Total Increase
        </p>
      </div>

      {/* 3 & 4. Percentage Increase vs Previous */}
      <div
        className="bg-slate-50 p-4 border border-slate-200 rounded-lg shadow-xs"
        id="card-percentage-increase"
      >
        <p className="text-[10px] uppercase font-bold text-slate-500 mb-1 tracking-wider">
          Percentage Increase
        </p>
        <p className={`text-2xl font-bold ${isHighIncrease ? 'text-red-600' : 'text-amber-600'}`}>
          {isIncrease ? '+' : ''}{summary.percentage_increase ?? 0}%
        </p>
        <p className="text-xs text-slate-500 mt-1">
          vs. Previous: {summary.currency || '₹'}{(summary.sum_previous ?? 0).toLocaleString('en-IN')}
        </p>
      </div>
    </div>
  );
};
