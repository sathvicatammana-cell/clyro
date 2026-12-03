import React, { useState, useMemo } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  TrendingUp,
  BarChart3,
  PieChart as PieIcon,
  Calendar,
  Layers,
  AlertCircle,
  Filter,
  Sparkles,
} from 'lucide-react';
import {
  AwsAccountType,
  ChartType,
  TimeGranularity,
  DateRangePreset,
  GroupByDimension,
  GraphFilterState,
  HistoricalDataPoint,
  CostRecord,
} from '../types';
import {
  filterCostRecords,
  aggregateCostByTime,
  aggregateByDimensions,
  FilterCriteria,
} from '../services/analyticsEngine';
import { getCachedCostRecords, getDatasetMetadata } from '../services/datasetService';

interface CostAnalyticsSectionProps {
  account?: AwsAccountType;
  accountRatio?: number;
  availableServices?: any[];
  filterState?: GraphFilterState;
  onFilterChange?: (filters: Partial<GraphFilterState>) => void;
  historicalData?: HistoricalDataPoint[];
  costRecords?: CostRecord[];
}

const PALETTE = [
  '#FF9900', // Amazon Orange (Primary)
  '#2563EB', // Blue
  '#10B981', // Emerald
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#F59E0B', // Amber
  '#06B6D4', // Cyan
  '#64748B', // Slate
];

export const CostAnalyticsSection: React.FC<CostAnalyticsSectionProps> = ({
  account = 'all',
  accountRatio = 1.0,
  filterState: controlledFilterState,
  onFilterChange: controlledOnFilterChange,
  historicalData: propHistoricalData,
  costRecords: propCostRecords,
}) => {
  // Internal filter state if not externally provided
  const [internalFilters, setInternalFilters] = useState<GraphFilterState>({
    account: account,
    service: 'all',
    region: 'all',
    tagKey: 'team',
    tagValue: 'all',
    dateRange: '30d',
    timeGranularity: 'daily',
    chartType: 'line',
    groupBy: 'service',
  });

  const activeFilters = controlledFilterState || internalFilters;

  const handleFilterUpdate = (updates: Partial<GraphFilterState>) => {
    if (controlledOnFilterChange) {
      controlledOnFilterChange(updates);
    } else {
      setInternalFilters((prev) => ({ ...prev, ...updates }));
    }
  };

  const [showCustomDates, setShowCustomDates] = useState(activeFilters.dateRange === 'custom');

  // Use props or cached records
  const records = useMemo(() => {
    if (propCostRecords && propCostRecords.length > 0) return propCostRecords;
    return getCachedCostRecords();
  }, [propCostRecords]);

  // Metadata from dataset (recomputed whenever records load/update)
  const meta = useMemo(() => getDatasetMetadata(records), [records]);

  // Available tag values based on selected Tag Dimension (or all values when All Tags is selected)
  const tagValueOptions = useMemo(() => {
    if (!meta?.tagValuesByKey) return [];
    if (activeFilters.tagKey && activeFilters.tagKey !== 'all') {
      return meta.tagValuesByKey[activeFilters.tagKey] || [];
    }
    const allVals = new Set<string>();
    (Object.values(meta.tagValuesByKey) as string[][]).forEach((vals) => {
      vals.forEach((v) => allVals.add(v));
    });
    return Array.from(allVals).sort();
  }, [meta, activeFilters.tagKey]);

  // Filter criteria
  const filterCriteria: FilterCriteria = useMemo(() => {
    return {
      account: activeFilters.account !== 'all' ? activeFilters.account : account !== 'all' ? account : undefined,
      service: activeFilters.service !== 'all' ? activeFilters.service : undefined,
      tagKey: activeFilters.tagKey !== 'all' ? activeFilters.tagKey : undefined,
      tagValue: activeFilters.tagValue !== 'all' ? activeFilters.tagValue : undefined,
      dateRange: activeFilters.dateRange,
      timeGranularity: activeFilters.timeGranularity,
      customStartDate: activeFilters.customStartDate,
      customEndDate: activeFilters.customEndDate,
    };
  }, [activeFilters, account]);

  // Filtered records
  const filteredRecords = useMemo(() => {
    return filterCostRecords(records, filterCriteria);
  }, [records, filterCriteria]);

  // Chart data for time-based graphs (Line & Stacked Bar)
  const timeChartData = useMemo(() => {
    return aggregateCostByTime(filteredRecords, activeFilters.timeGranularity);
  }, [filteredRecords, activeFilters.timeGranularity]);

  // Dimension-based data for Bar & Pie charts
  const dimensionData = useMemo(() => {
    const primary =
      activeFilters.groupBy === 'tag'
        ? 'tag'
        : activeFilters.groupBy === 'account'
        ? 'account'
        : 'service';

    return aggregateByDimensions(filteredRecords, primary, undefined, activeFilters.tagKey !== 'all' ? activeFilters.tagKey : 'team');
  }, [filteredRecords, activeFilters.groupBy, activeFilters.tagKey]);

  // Total filtered spend
  const totalSpend = useMemo(() => {
    return Math.round(filteredRecords.reduce((sum, r) => sum + r.netCost, 0));
  }, [filteredRecords]);

  // Handle Date Range preset
  const handleDatePresetChange = (preset: DateRangePreset) => {
    if (preset === 'custom') {
      setShowCustomDates(true);
      handleFilterUpdate({ dateRange: preset });
    } else {
      setShowCustomDates(false);
      handleFilterUpdate({ dateRange: preset });
    }
  };

  // Distinct services detected in the current filtered set for multi-line legend
  const presentServices = useMemo(() => {
    const svcs = new Set<string>();
    filteredRecords.forEach((r) => svcs.add(r.service.toLowerCase()));
    return Array.from(svcs).slice(0, 5);
  }, [filteredRecords]);

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-6" id="cost-analytics-section">
      {/* 6. COST ANALYTICS FILTERS */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-[#FF9900]" />
            <h2 className="text-base font-bold text-slate-900 uppercase tracking-wide">
              Cost Analytics Filters
            </h2>
            <span className="text-xs text-slate-500 font-normal">
              — Dynamic Cloud Cost Aggregator
            </span>
          </div>

          {/* Chart Type Selector Pills */}
          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-md">
            <button
              onClick={() => handleFilterUpdate({ chartType: 'line' })}
              className={`inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-bold rounded cursor-pointer transition-colors ${
                activeFilters.chartType === 'line'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 text-[#FF9900]" />
              <span>Line</span>
            </button>

            <button
              onClick={() => handleFilterUpdate({ chartType: 'bar' })}
              className={`inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-bold rounded cursor-pointer transition-colors ${
                activeFilters.chartType === 'bar'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-blue-600" />
              <span>Bar</span>
            </button>

            <button
              onClick={() => handleFilterUpdate({ chartType: 'stacked_bar' })}
              className={`inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-bold rounded cursor-pointer transition-colors ${
                activeFilters.chartType === 'stacked_bar'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-emerald-600" />
              <span>Stacked</span>
            </button>

            <button
              onClick={() => handleFilterUpdate({ chartType: 'pie' })}
              className={`inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-bold rounded cursor-pointer transition-colors ${
                activeFilters.chartType === 'pie'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PieIcon className="w-3.5 h-3.5 text-purple-600" />
              <span>Pie</span>
            </button>
          </div>
        </div>

        {/* Filter Controls Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          {/* 1. AWS Account Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              AWS Account
            </label>
            <select
              value={activeFilters.account}
              onChange={(e) => handleFilterUpdate({ account: e.target.value as AwsAccountType })}
              className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1.5 text-slate-800 font-semibold focus:ring-1 focus:ring-[#FF9900]"
            >
              <option value="all">All Accounts</option>
              <option value="production">Production (112233445566)</option>
              <option value="development">Development (223344556677)</option>
              <option value="testing">Testing (334455667788)</option>
              <option value="analytics">Analytics (445566778899)</option>
            </select>
          </div>

          {/* 2. Tag Dimension */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Tag Dimension
            </label>
            <select
              value={activeFilters.tagKey}
              onChange={(e) =>
                handleFilterUpdate({
                  tagKey: e.target.value,
                  tagValue: 'all',
                })
              }
              className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1.5 text-slate-800 font-semibold focus:ring-1 focus:ring-[#FF9900]"
            >
              <option value="all">All Tags</option>
              {(meta?.tagKeys || []).map((k) => (
                <option key={k} value={k}>
                  Tag: {k.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Tag Value */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Tag Value
            </label>
            <select
              value={activeFilters.tagValue}
              onChange={(e) => handleFilterUpdate({ tagValue: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1.5 text-slate-800 font-semibold focus:ring-1 focus:ring-[#FF9900]"
            >
              <option value="all">All Values</option>
              {tagValueOptions.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Service */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Service
            </label>
            <select
              value={activeFilters.service}
              onChange={(e) => handleFilterUpdate({ service: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1.5 text-slate-800 font-semibold focus:ring-1 focus:ring-[#FF9900]"
            >
              <option value="all">All Services</option>
              {(meta?.availableServices || []).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* 5. Group By */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Group By
            </label>
            <select
              value={activeFilters.groupBy}
              onChange={(e) => handleFilterUpdate({ groupBy: e.target.value as GroupByDimension })}
              className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1.5 text-slate-800 font-semibold focus:ring-1 focus:ring-[#FF9900]"
            >
              <option value="service">Service</option>
              <option value="tag">Tag</option>
              <option value="account">AWS Account</option>
              <option value="time">Time Dimension</option>
            </select>
          </div>
        </div>

        {/* Granularity and Date Range Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100 text-xs">
          {/* Time Granularity */}
          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Granularity:</span>
            {(['hourly', 'daily', 'weekly', 'monthly', 'yearly'] as TimeGranularity[]).map((g) => (
              <button
                key={g}
                onClick={() => handleFilterUpdate({ timeGranularity: g })}
                className={`px-2 py-0.5 rounded capitalize font-medium cursor-pointer transition-colors ${
                  activeFilters.timeGranularity === g
                    ? 'bg-slate-800 text-[#FF9900] font-bold'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          {/* Date Range Presets */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase mr-1">Range:</span>
            {[
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: '7d', label: '7D' },
              { id: '30d', label: '30D' },
              { id: '3m', label: '3M' },
              { id: '6m', label: '6M' },
              { id: '1y', label: '1Y' },
              { id: 'custom', label: 'Custom' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => handleDatePresetChange(p.id as DateRangePreset)}
                className={`px-2 py-0.5 rounded text-xs font-semibold cursor-pointer transition-colors ${
                  activeFilters.dateRange === p.id
                    ? 'bg-[#FF9900] text-[#131921]'
                    : 'text-slate-600 bg-slate-100 hover:bg-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Date Range Inputs */}
        {showCustomDates && (
          <div className="flex flex-wrap items-center gap-3 p-3 bg-amber-50/70 border border-amber-200 rounded text-xs text-amber-900">
            <Calendar className="w-4 h-4 text-amber-600" />
            <span className="font-semibold">Custom Date Range:</span>
            <div className="flex items-center space-x-2">
              <label className="text-[11px] font-bold uppercase">From:</label>
              <input
                type="date"
                defaultValue={activeFilters.customStartDate || '2026-08-01'}
                onChange={(e) => handleFilterUpdate({ customStartDate: e.target.value })}
                className="bg-white border border-amber-300 rounded px-2 py-1 text-slate-800"
              />
            </div>
            <div className="flex items-center space-x-2">
              <label className="text-[11px] font-bold uppercase">To:</label>
              <input
                type="date"
                defaultValue={activeFilters.customEndDate || '2026-08-31'}
                onChange={(e) => handleFilterUpdate({ customEndDate: e.target.value })}
                className="bg-white border border-amber-300 rounded px-2 py-1 text-slate-800"
              />
            </div>
            <span className="text-xs text-amber-700 font-medium">
              (Aggregating cost records across selected bounds)
            </span>
          </div>
        )}
      </div>

      {/* 7. MAIN GRAPH DISPLAY */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-bold text-slate-900">
              {activeFilters.chartType === 'line' && 'Time Trend & Anomaly Trajectory (Date vs Cost)'}
              {activeFilters.chartType === 'bar' && `Cost Breakdown by ${activeFilters.groupBy.toUpperCase()}`}
              {activeFilters.chartType === 'stacked_bar' && 'Composition Over Time'}
              {activeFilters.chartType === 'pie' && `Cost Distribution (${activeFilters.groupBy.toUpperCase()})`}
            </span>
            <span className="text-xs text-slate-500">
              (Filtered Records: {filteredRecords.length} of {records.length})
            </span>
          </div>

          <div className="flex items-center space-x-3 text-xs text-slate-600">
            <span>
              Total Incurred: <strong className="text-slate-900 font-bold">₹{totalSpend.toLocaleString('en-IN')}</strong>
            </span>
            <span>•</span>
            <span>
              Currency: <strong className="text-slate-800">INR (₹)</strong>
            </span>
          </div>
        </div>

        {/* Render Graph based on chartType */}
        <div className="h-72 sm:h-80 w-full bg-slate-50/50 rounded-lg p-2 border border-slate-100">
          {activeFilters.chartType === 'line' && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeChartData} margin={{ top: 15, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={(val) => `₹${val}`}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-[#131921] text-white p-3 rounded shadow-lg border border-slate-700 text-xs space-y-1">
                          <p className="font-bold text-[#FF9900]">{data.full_date || label}</p>
                          <p className="text-sm font-black">Total Cost: ₹{data.cost?.toLocaleString('en-IN')}</p>
                          {presentServices.map((s) =>
                            data[s] !== undefined ? (
                              <p key={s} className="text-slate-300 capitalize">
                                {s}: ₹{Number(data[s]).toLocaleString('en-IN')}
                              </p>
                            ) : null
                          )}
                          {data.is_anomaly && (
                            <div className="mt-1 pt-1 border-t border-slate-700 flex items-center space-x-1 text-red-400 font-bold">
                              <AlertCircle className="w-3.5 h-3.5" />
                              <span>Anomaly Spike Detected</span>
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="cost"
                  name="Total Spend"
                  stroke="#131921"
                  strokeWidth={3}
                  dot={false}
                />
                {presentServices.map((svc, i) => (
                  <Line
                    key={svc}
                    type="monotone"
                    dataKey={svc}
                    name={svc.charAt(0).toUpperCase() + svc.slice(1)}
                    stroke={PALETTE[(i + 1) % PALETTE.length]}
                    strokeWidth={2}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}

          {activeFilters.chartType === 'bar' && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dimensionData} margin={{ top: 15, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={(val) => `₹${val}`}
                />
                <Tooltip
                  formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Cost']}
                  contentStyle={{ backgroundColor: '#131921', color: '#fff', borderRadius: 6 }}
                />
                <Bar dataKey="value" name="Cost (₹)" fill="#FF9900" radius={[4, 4, 0, 0]}>
                  {dimensionData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={PALETTE[index % PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}

          {activeFilters.chartType === 'stacked_bar' && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeChartData.slice(-14)} margin={{ top: 15, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={(val) => `₹${val}`}
                />
                <Tooltip contentStyle={{ backgroundColor: '#131921', color: '#fff', borderRadius: 6 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {presentServices.map((svc, i) => (
                  <Bar
                    key={svc}
                    dataKey={svc}
                    stackId="a"
                    name={svc.charAt(0).toUpperCase() + svc.slice(1)}
                    fill={PALETTE[i % PALETTE.length]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          )}

          {activeFilters.chartType === 'pie' && (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={dimensionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                >
                  {dimensionData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={PALETTE[index % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Cost']}
                  contentStyle={{ backgroundColor: '#131921', color: '#fff', borderRadius: 6 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </section>
  );
};
