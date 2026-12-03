import React, { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { ArrowLeftRight, TrendingUp, TrendingDown, Calendar, Layers, CheckCircle2 } from 'lucide-react';
import { AwsAccountType, CostRecord } from '../types';
import { computePeriodComparison, aggregateByDimensions } from '../services/analyticsEngine';
import { getCachedCostRecords, getDatasetMetadata } from '../services/datasetService';

interface CostComparisonSectionProps {
  account?: AwsAccountType;
  accountRatio?: number;
  costRecords?: CostRecord[];
}

type ComparisonPreset = 'august_vs_july' | 'august_vs_september' | 'month_vs_last_month' | 'custom';
type ComparisonDimension = 'total' | 'service' | 'tag' | 'region' | 'account';

interface ComparisonRow {
  key: string;
  name: string;
  previous: number;
  current: number;
  absDiff: number;
  pctDiff: number;
  trend: 'increase' | 'decrease' | 'stable';
}

export const CostComparisonSection: React.FC<CostComparisonSectionProps> = ({
  account = 'all',
  accountRatio = 1.0,
  costRecords: propCostRecords,
}) => {
  const [preset, setPreset] = useState<ComparisonPreset>('august_vs_july');
  const [dimension, setDimension] = useState<ComparisonDimension>('service');

  const records = useMemo(() => {
    if (propCostRecords && propCostRecords.length > 0) return propCostRecords;
    return getCachedCostRecords();
  }, [propCostRecords]);

  // Labels for the two compared periods
  const periodLabels = useMemo(() => {
    switch (preset) {
      case 'august_vs_july':
        return { prev: 'July 2026', curr: 'August 2026' };
      case 'august_vs_september':
        return { prev: 'August 2026', curr: 'September 2026 (MTD)' };
      case 'month_vs_last_month':
        return { prev: 'Last Month', curr: 'This Month' };
      case 'custom':
        return { prev: 'Period A', curr: 'Period B' };
    }
  }, [preset]);

  // Comparison data directly from Kaggle dataset records
  const comparisonData: ComparisonRow[] = useMemo(() => {
    let currMonth = 8;
    let prevMonth = 7;
    let year = 2026;

    if (preset === 'august_vs_september') {
      prevMonth = 8;
      currMonth = 9;
    }

    const currRecs = records.filter((r) => r.year === year && r.month === currMonth);
    const prevRecs = records.filter((r) => r.year === year && r.month === prevMonth);

    if (dimension === 'total') {
      const pTotal = Math.round(prevRecs.reduce((s, r) => s + r.netCost, 0));
      const cTotal = Math.round(currRecs.reduce((s, r) => s + r.netCost, 0));
      const diff = cTotal - pTotal;
      const pct = pTotal > 0 ? parseFloat(((diff / pTotal) * 100).toFixed(1)) : 0;
      return [
        {
          key: 'total',
          name: 'Total AWS Incurred Spend',
          previous: pTotal,
          current: cTotal,
          absDiff: diff,
          pctDiff: pct,
          trend: diff > 0 ? 'increase' : diff < 0 ? 'decrease' : 'stable',
        },
      ];
    }

    if (dimension === 'service') {
      const svcs = ['Compute', 'Database', 'Storage', 'Networking', 'Analytics', 'Container', 'Serverless'];
      return svcs.map((s) => {
        const p = Math.round(prevRecs.filter((r) => r.service === s).reduce((sum, r) => sum + r.netCost, 0));
        const c = Math.round(currRecs.filter((r) => r.service === s).reduce((sum, r) => sum + r.netCost, 0));
        const diff = c - p;
        const pct = p > 0 ? parseFloat(((diff / p) * 100).toFixed(1)) : 0;
        return {
          key: s,
          name: s,
          previous: p,
          current: c,
          absDiff: diff,
          pctDiff: pct,
          trend: diff > 0 ? 'increase' : diff < 0 ? 'decrease' : 'stable',
        };
      });
    }

    if (dimension === 'region') {
      const regions = ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-south-1', 'ap-southeast-1'];
      return regions.map((reg) => {
        const p = Math.round(prevRecs.filter((r) => r.region === reg).reduce((sum, r) => sum + r.netCost, 0));
        const c = Math.round(currRecs.filter((r) => r.region === reg).reduce((sum, r) => sum + r.netCost, 0));
        const diff = c - p;
        const pct = p > 0 ? parseFloat(((diff / p) * 100).toFixed(1)) : 0;
        return {
          key: reg,
          name: reg,
          previous: p,
          current: c,
          absDiff: diff,
          pctDiff: pct,
          trend: diff > 0 ? 'increase' : diff < 0 ? 'decrease' : 'stable',
        };
      });
    }

    if (dimension === 'account') {
      const accounts = [
        { id: '112233445566', name: 'Production' },
        { id: '223344556677', name: 'Development' },
        { id: '334455667788', name: 'Testing' },
        { id: '445566778899', name: 'Analytics' },
      ];
      return accounts.map((acct) => {
        const p = Math.round(prevRecs.filter((r) => r.account === acct.id).reduce((sum, r) => sum + r.netCost, 0));
        const c = Math.round(currRecs.filter((r) => r.account === acct.id).reduce((sum, r) => sum + r.netCost, 0));
        const diff = c - p;
        const pct = p > 0 ? parseFloat(((diff / p) * 100).toFixed(1)) : 0;
        return {
          key: acct.id,
          name: `${acct.name} (${acct.id})`,
          previous: p,
          current: c,
          absDiff: diff,
          pctDiff: pct,
          trend: diff > 0 ? 'increase' : diff < 0 ? 'decrease' : 'stable',
        };
      });
    }

    // Default: tag dimension
    const tags = ['engineering', 'data-platform', 'marketing', 'finance', 'operations'];
    return tags.map((t) => {
      const p = Math.round(
        prevRecs.filter((r) => (r.tags['team'] || '').toLowerCase() === t).reduce((sum, r) => sum + r.netCost, 0)
      );
      const c = Math.round(
        currRecs.filter((r) => (r.tags['team'] || '').toLowerCase() === t).reduce((sum, r) => sum + r.netCost, 0)
      );
      const diff = c - p;
      const pct = p > 0 ? parseFloat(((diff / p) * 100).toFixed(1)) : 0;
      return {
        key: t,
        name: `Team: ${t}`,
        previous: p,
        current: c,
        absDiff: diff,
        pctDiff: pct,
        trend: diff > 0 ? 'increase' : diff < 0 ? 'decrease' : 'stable',
      };
    });
  }, [records, preset, dimension]);

  // Totals for top cards
  const totalPrev = comparisonData.reduce((acc, r) => acc + r.previous, 0);
  const totalCurr = comparisonData.reduce((acc, r) => acc + r.current, 0);
  const totalAbsDiff = totalCurr - totalPrev;
  const totalPctDiff = totalPrev > 0 ? ((totalAbsDiff / totalPrev) * 100).toFixed(1) : '0.0';

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-6" id="cost-comparison-section">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <ArrowLeftRight className="w-5 h-5 text-[#FF9900]" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight uppercase">
              Period Cost Comparison
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Side-by-side period analysis: compare spending changes across accounts, services, tags, and regions
          </p>
        </div>

        {/* Preset Selector Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'august_vs_july', label: 'August vs July 2026' },
            { id: 'august_vs_september', label: 'August vs September' },
            { id: 'month_vs_last_month', label: 'This Month vs Last Month' },
          ].map((p) => (
            <button
              key={p.id}
              onClick={() => setPreset(p.id as ComparisonPreset)}
              className={`px-3 py-1 text-xs font-bold rounded-md cursor-pointer transition-colors ${
                preset === p.id
                  ? 'bg-slate-900 text-[#FF9900] shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Dimension Switcher Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-2 rounded-md border border-slate-200">
        <div className="flex items-center space-x-1">
          <span className="text-xs font-bold text-slate-500 uppercase mr-2">Compare By:</span>
          {(['service', 'tag', 'region', 'account', 'total'] as ComparisonDimension[]).map((dim) => (
            <button
              key={dim}
              onClick={() => setDimension(dim)}
              className={`px-3 py-1 text-xs font-bold rounded uppercase tracking-wider cursor-pointer transition-colors ${
                dimension === dim
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-300'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {dim}
            </button>
          ))}
        </div>

        {/* Overall Difference Badge */}
        <div className="flex items-center space-x-2 text-xs">
          <span className="text-slate-500">Net Delta:</span>
          <span
            className={`font-bold px-2 py-0.5 rounded ${
              totalAbsDiff > 0
                ? 'bg-red-100 text-red-700'
                : 'bg-emerald-100 text-emerald-700'
            }`}
          >
            {totalAbsDiff > 0 ? '+' : ''}₹{(totalAbsDiff ?? 0).toLocaleString('en-IN')} ({totalAbsDiff > 0 ? '+' : ''}
            {totalPctDiff}%)
          </span>
        </div>
      </div>

      {/* Side-by-Side Comparison Chart */}
      <div className="h-64 sm:h-72 w-full bg-slate-50/50 rounded-lg p-3 border border-slate-100">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={comparisonData} margin={{ top: 15, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
            <YAxis
              tick={{ fill: '#64748b', fontSize: 11 }}
              tickFormatter={(val) => `₹${val}`}
            />
            <Tooltip
              formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`]}
              contentStyle={{ backgroundColor: '#131921', color: '#fff', borderRadius: 6 }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar
              dataKey="previous"
              name={periodLabels.prev}
              fill="#64748B"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="current"
              name={periodLabels.curr}
              fill="#FF9900"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed Side-by-Side Comparison Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="min-w-full divide-y divide-slate-200 text-xs">
          <thead className="bg-[#131921] text-white">
            <tr>
              <th className="px-4 py-3 text-left font-bold tracking-wider uppercase">
                {dimension.toUpperCase()} DIMENSION
              </th>
              <th className="px-4 py-3 text-right font-bold tracking-wider uppercase">
                {periodLabels.prev} (₹)
              </th>
              <th className="px-4 py-3 text-right font-bold tracking-wider uppercase">
                {periodLabels.curr} (₹)
              </th>
              <th className="px-4 py-3 text-right font-bold tracking-wider uppercase">
                Absolute Difference (₹)
              </th>
              <th className="px-4 py-3 text-right font-bold tracking-wider uppercase">
                Percentage Difference
              </th>
              <th className="px-4 py-3 text-center font-bold tracking-wider uppercase">
                Trajectory
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-100 text-slate-800">
            {comparisonData.map((row, idx) => (
              <tr
                key={row.key}
                className={`hover:bg-slate-50 transition-colors ${
                  idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'
                }`}
              >
                <td className="px-4 py-3 font-bold text-slate-900">{row.name}</td>
                <td className="px-4 py-3 text-right text-slate-600">
                  ₹{(row.previous ?? 0).toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3 text-right font-bold text-slate-900">
                  ₹{(row.current ?? 0).toLocaleString('en-IN')}
                </td>
                <td
                  className={`px-4 py-3 text-right font-bold ${
                    row.absDiff > 0 ? 'text-red-600' : row.absDiff < 0 ? 'text-emerald-600' : 'text-slate-600'
                  }`}
                >
                  {row.absDiff > 0 ? '+' : ''}₹{(row.absDiff ?? 0).toLocaleString('en-IN')}
                </td>
                <td
                  className={`px-4 py-3 text-right font-semibold ${
                    row.pctDiff > 0 ? 'text-red-600' : row.pctDiff < 0 ? 'text-emerald-600' : 'text-slate-600'
                  }`}
                >
                  {row.pctDiff > 0 ? '+' : ''}
                  {row.pctDiff}%
                </td>
                <td className="px-4 py-3 text-center">
                  {row.trend === 'increase' ? (
                    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-bold bg-red-100 text-red-700">
                      <TrendingUp className="w-3 h-3" />
                      <span>Increase</span>
                    </span>
                  ) : row.trend === 'decrease' ? (
                    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-700">
                      <TrendingDown className="w-3 h-3" />
                      <span>Decrease</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-600">
                      <span>Stable</span>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
