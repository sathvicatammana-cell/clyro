import React, { useState, useMemo } from 'react';
import { Calculator, ArrowDownRight, Sparkles, HelpCircle, Building2, Tag, Globe } from 'lucide-react';
import { ServiceCostItem, AwsAccountType, CostRecord } from '../types';
import { simulateWhatIf } from '../services/analyticsEngine';
import { getCachedCostRecords, getDatasetMetadata } from '../services/datasetService';

interface WhatIfSectionProps {
  availableServices?: ServiceCostItem[];
  activeAccount?: AwsAccountType;
  accountRatio?: number;
  costRecords?: CostRecord[];
}

export const WhatIfSection: React.FC<WhatIfSectionProps> = ({
  availableServices,
  activeAccount = 'all',
  accountRatio = 1.0,
  costRecords: propCostRecords,
}) => {
  const [selectedService, setSelectedService] = useState<string>('all');
  const [selectedTagKey, setSelectedTagKey] = useState<string>('team');
  const [selectedTagValue, setSelectedTagValue] = useState<string>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [selectedAccount, setSelectedAccount] = useState<AwsAccountType>(activeAccount);
  const [reductionPct, setReductionPct] = useState<number>(20);

  const presetSteps = [5, 10, 20, 30, 50];

  const records = useMemo(() => {
    if (propCostRecords && propCostRecords.length > 0) return propCostRecords;
    return getCachedCostRecords();
  }, [propCostRecords]);

  const meta = useMemo(() => getDatasetMetadata(records), [records]);

  // Run dynamic simulation on cloud cost dataset
  const simulation = useMemo(() => {
    return simulateWhatIf(records, {
      service: selectedService !== 'all' ? selectedService : undefined,
      tagKey: selectedTagValue !== 'all' ? selectedTagKey : undefined,
      tagValue: selectedTagValue !== 'all' ? selectedTagValue : undefined,
      region: selectedRegion !== 'all' ? selectedRegion : undefined,
      account: selectedAccount !== 'all' ? selectedAccount : undefined,
      reductionPct,
    });
  }, [records, selectedService, selectedTagKey, selectedTagValue, selectedRegion, selectedAccount, reductionPct]);

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-6" id="what-if-analysis-section">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <Calculator className="w-5 h-5 text-[#FF9900]" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight uppercase">
              What-If Analysis
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Interactive Cost Reduction Simulator — model the impact of resource right-sizing on cloud cost records
          </p>
        </div>

        <span className="text-xs font-mono font-bold bg-amber-50 text-amber-900 border border-amber-200 px-2.5 py-1 rounded">
          Dataset Simulation Mode
        </span>
      </div>

      {/* Control Dimensions (Service, Tag, Region, Account) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        {/* Service Selector */}
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
            Target Service
          </label>
          <select
            value={selectedService}
            onChange={(e) => setSelectedService(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 font-bold text-slate-800 focus:ring-1 focus:ring-[#FF9900]"
          >
            <option value="all">All Services</option>
            {(meta?.availableServices || []).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Tag Selector */}
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
            Target Tag Value ({selectedTagKey.toUpperCase()})
          </label>
          <select
            value={selectedTagValue}
            onChange={(e) => setSelectedTagValue(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 font-bold text-slate-800 focus:ring-1 focus:ring-[#FF9900]"
          >
            <option value="all">All Tag Values</option>
            {((meta?.tagValuesByKey && meta.tagValuesByKey[selectedTagKey]) || []).map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>

        {/* Region Selector */}
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
            Target Region
          </label>
          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 font-bold text-slate-800 focus:ring-1 focus:ring-[#FF9900]"
          >
            <option value="all">All Regions</option>
            {(meta?.availableRegions || []).map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        {/* Account Selector */}
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
            AWS Account Scope
          </label>
          <select
            value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value as AwsAccountType)}
            className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 font-bold text-slate-800 focus:ring-1 focus:ring-[#FF9900]"
          >
            <option value="all">All Accounts (Consolidated)</option>
            <option value="production">Production (112233445566)</option>
            <option value="development">Development (223344556677)</option>
            <option value="testing">Testing (334455667788)</option>
            <option value="analytics">Analytics (445566778899)</option>
          </select>
        </div>
      </div>

      {/* Usage Reduction Slider & Presets */}
      <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Simulate Usage Reduction:
          </label>
          <span className="text-sm font-black text-[#FF9900] bg-white px-2.5 py-0.5 rounded border border-slate-200">
            -{reductionPct}% Usage
          </span>
        </div>

        <input
          type="range"
          min="0"
          max="75"
          step="5"
          value={reductionPct}
          onChange={(e) => setReductionPct(Number(e.target.value))}
          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#FF9900]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[11px] text-slate-500">Quick Presets:</span>
          <div className="flex items-center space-x-1.5">
            {presetSteps.map((step) => (
              <button
                key={step}
                onClick={() => setReductionPct(step)}
                className={`px-2.5 py-1 text-xs font-bold rounded cursor-pointer transition-colors ${
                  reductionPct === step
                    ? 'bg-slate-900 text-[#FF9900]'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                -{step}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Simulation Results Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1">
            Current Spend
          </span>
          <div className="text-2xl font-black text-slate-900">
            ₹{(simulation.currentCost ?? 0).toLocaleString('en-IN')}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Aggregated from {simulation.matchedRecordCount} billing records
          </span>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1">
            Estimated Spend
          </span>
          <div className="text-2xl font-black text-slate-900">
            ₹{(simulation.estimatedCost ?? 0).toLocaleString('en-IN')}
          </div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">
            Post {reductionPct}% reduction
          </span>
        </div>

        <div className="bg-emerald-50/80 border border-emerald-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              Estimated Monthly Savings
            </span>
            <ArrowDownRight className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700">
            ₹{(simulation.savings ?? 0).toLocaleString('en-IN')}
          </div>
          <span className="text-[11px] text-emerald-800 font-medium mt-1 block">
            Save {reductionPct}% on simulated scope
          </span>
        </div>
      </div>

      {/* Required Disclaimer */}
      <div className="bg-slate-100/80 border border-slate-200 rounded-md px-3.5 py-2.5 flex items-center space-x-2 text-xs text-slate-600">
        <HelpCircle className="w-4 h-4 text-slate-500 shrink-0" />
        <span className="font-semibold text-slate-700">
          Disclaimer: Estimate only. Not a guaranteed saving. Actual savings depend on AWS reserved instance commitments, minimum usage tiers, and data transfer rates.
        </span>
      </div>
    </section>
  );
};
