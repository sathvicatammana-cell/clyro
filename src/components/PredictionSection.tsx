import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  Sparkles,
  HelpCircle,
  Sliders,
  Layers,
  Building2,
  Tag,
  Globe,
} from 'lucide-react';
import { ServiceCostItem, AwsAccountType, CostRecord } from '../types';
import { forecastNextPeriod } from '../services/analyticsEngine';
import { getCachedCostRecords, getDatasetMetadata } from '../services/datasetService';

interface PredictionSectionProps {
  costItems?: ServiceCostItem[];
  activeAccount?: AwsAccountType;
  accountRatio?: number;
  costRecords?: CostRecord[];
}

type ForecastTarget = 'total' | 'service' | 'tag' | 'region' | 'account';

export const PredictionSection: React.FC<PredictionSectionProps> = ({
  costItems = [],
  activeAccount = 'all',
  accountRatio = 1.0,
  costRecords: propCostRecords,
}) => {
  const [forecastTarget, setForecastTarget] = useState<ForecastTarget>('total');
  const [specificTarget, setSpecificTarget] = useState<string>('Compute');
  const [usageIncreasePct, setUsageIncreasePct] = useState<number>(0);
  const [methodology, setMethodology] = useState<'linear' | 'moving_avg'>('moving_avg');

  const records = useMemo(() => {
    if (propCostRecords && propCostRecords.length > 0) return propCostRecords;
    return getCachedCostRecords();
  }, [propCostRecords]);

  const meta = useMemo(() => getDatasetMetadata(records), [records]);

  // Compute forecast values using analyticsEngine
  const forecastData = useMemo(() => {
    return forecastNextPeriod(records, {
      target: forecastTarget,
      targetKey: forecastTarget === 'total' ? undefined : specificTarget,
      methodology,
      growthPct: usageIncreasePct,
    });
  }, [records, forecastTarget, specificTarget, methodology, usageIncreasePct]);

  const presetIncreases = [
    { label: 'Baseline (+0%)', value: 0 },
    { label: '+10% Usage', value: 10 },
    { label: '+25% Growth', value: 25 },
    { label: '+50% Surge', value: 50 },
  ];

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-6" id="future-cost-prediction-section">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-[#FF9900]" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight uppercase">
              Future Cost Forecast
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Predictive modeling using Linear Regression and 3-Month Weighted Moving Averages on Cloud Budget data
          </p>
        </div>

        <span className="text-xs font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded">
          Confidence: {forecastData.confidence}%
        </span>
      </div>

      {/* Target & Methodology Selectors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        {/* Forecast Target */}
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
            Forecast Scope
          </label>
          <select
            value={forecastTarget}
            onChange={(e) => {
              const val = e.target.value as ForecastTarget;
              setForecastTarget(val);
              if (val === 'service') setSpecificTarget(meta.availableServices[0] || 'Compute');
              else if (val === 'tag') setSpecificTarget('engineering');
              else if (val === 'region') setSpecificTarget(meta.availableRegions[0] || 'us-east-1');
              else if (val === 'account') setSpecificTarget('112233445566');
            }}
            className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 font-bold text-slate-800 focus:ring-1 focus:ring-[#FF9900]"
          >
            <option value="total">Total Cost (Consolidated)</option>
            <option value="service">Specific Service</option>
            <option value="tag">Specific Tag Value</option>
            <option value="region">Specific Region</option>
            <option value="account">Specific AWS Account</option>
          </select>
        </div>

        {/* Sub-target selector */}
        {forecastTarget !== 'total' && (
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Select {forecastTarget.toUpperCase()}
            </label>
            <select
              value={specificTarget}
              onChange={(e) => setSpecificTarget(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 font-bold text-slate-800 focus:ring-1 focus:ring-[#FF9900]"
            >
              {forecastTarget === 'service' &&
                (meta?.availableServices || []).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              {forecastTarget === 'tag' &&
                ((meta?.tagValuesByKey && meta.tagValuesByKey['team']) || ['engineering', 'data-platform', 'marketing']).map((t) => (
                  <option key={t} value={t}>
                    Team: {t}
                  </option>
                ))}
              {forecastTarget === 'region' &&
                (meta?.availableRegions || []).map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              {forecastTarget === 'account' && (
                <>
                  <option value="112233445566">Production (112233445566)</option>
                  <option value="223344556677">Development (223344556677)</option>
                  <option value="334455667788">Testing (334455667788)</option>
                  <option value="445566778899">Analytics (445566778899)</option>
                </>
              )}
            </select>
          </div>
        )}

        {/* Methodology */}
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
            Prediction Algorithm
          </label>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setMethodology('moving_avg')}
              className={`flex-1 py-1.5 px-2 rounded font-bold transition-colors cursor-pointer ${
                methodology === 'moving_avg'
                  ? 'bg-slate-900 text-[#FF9900]'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Moving Average
            </button>
            <button
              onClick={() => setMethodology('linear')}
              className={`flex-1 py-1.5 px-2 rounded font-bold transition-colors cursor-pointer ${
                methodology === 'linear'
                  ? 'bg-slate-900 text-[#FF9900]'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Linear Regression
            </button>
          </div>
        </div>
      </div>

      {/* Workload Growth Simulation Slider & Pills */}
      <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Workload Growth Simulation:
          </label>
          <span className="text-sm font-black text-[#FF9900] bg-white px-2.5 py-0.5 rounded border border-slate-200">
            +{usageIncreasePct}% Workload Surge
          </span>
        </div>

        <input
          type="range"
          min="0"
          max="50"
          step="5"
          value={usageIncreasePct}
          onChange={(e) => setUsageIncreasePct(Number(e.target.value))}
          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#FF9900]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[11px] text-slate-500">Preset Scenarios:</span>
          <div className="flex items-center space-x-1.5">
            {presetIncreases.map((preset) => (
              <button
                key={preset.value}
                onClick={() => setUsageIncreasePct(preset.value)}
                className={`px-2.5 py-1 text-xs font-bold rounded cursor-pointer transition-colors ${
                  usageIncreasePct === preset.value
                    ? 'bg-slate-900 text-[#FF9900]'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Hero Forecast Display */}
      <div className="bg-slate-900 text-white rounded-lg p-6 text-center space-y-2">
        <span className="text-xs uppercase font-bold tracking-widest text-[#FF9900] block">
          Next Month Estimated Range ({forecastTarget.toUpperCase()})
        </span>
        <div className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-white">
          {forecastData.rangeText}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-300 pt-2">
          <span>
            Expected Mean: <strong className="text-white">₹{(forecastData.expected ?? 0).toLocaleString('en-IN')}</strong>
          </span>
          <span>•</span>
          <span>
            Current Baseline: <strong className="text-slate-400">₹{(forecastData.baseline ?? 0).toLocaleString('en-IN')}</strong>
          </span>
          <span>•</span>
          <span className="text-amber-400 font-bold">
            Projected Change: {forecastData.netIncrease >= 0 ? '+' : ''}₹{(forecastData.netIncrease ?? 0).toLocaleString('en-IN')} ({forecastData.netIncrease >= 0 ? '+' : ''}{forecastData.pctIncrease}%)
          </span>
        </div>
      </div>

      {/* Required Prompt Disclaimer */}
      <div className="bg-slate-100/80 border border-slate-200 rounded-md px-3.5 py-2.5 flex items-center space-x-2 text-xs text-slate-600">
        <HelpCircle className="w-4 h-4 text-slate-500 shrink-0" />
        <span className="font-semibold text-slate-700">
          Disclaimer: Forecast based on historical spending patterns. Actual AWS billing may vary depending on unexpected architectural changes or regional pricing updates.
        </span>
      </div>
    </section>
  );
};
