import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceDot,
  Dot,
} from 'recharts';
import { Calendar, Filter, TrendingUp, AlertCircle, Layers } from 'lucide-react';
import { HistoricalDataPoint, ServiceCostItem } from '../types';

interface CostTrendLineGraphProps {
  data: HistoricalDataPoint[];
  period: string;
  setPeriod: (p: string) => void;
  selectedService: string;
  setSelectedService: (s: string) => void;
  availableServices?: ServiceCostItem[];
  currency?: string;
}

export const CostTrendLineGraph: React.FC<CostTrendLineGraphProps> = ({
  data,
  period,
  setPeriod,
  selectedService,
  setSelectedService,
  availableServices = [],
  currency = '₹',
}) => {
  const [customRangeOpen, setCustomRangeOpen] = useState(false);
  const [customStartDate, setCustomStartDate] = useState('2025-08-01');
  const [customEndDate, setCustomEndDate] = useState('2025-08-31');

  const periodOptions = [
    { id: '7d', label: '7 Days' },
    { id: '30d', label: '30 Days' },
    { id: '3m', label: '3 Months' },
    { id: '6m', label: '6 Months' },
    { id: '1y', label: '1 Year' },
    { id: 'custom', label: 'Custom Date' },
  ];

  // Dynamically show Total Cost + buttons according to our user selected services
  const serviceOptions = [
    { id: 'all', label: 'Total Cost' },
    ...(availableServices && availableServices.length > 0
      ? availableServices.map((svc) => ({
          id: svc.service_id,
          label: svc.service.toUpperCase(),
        }))
      : [
          { id: 'ec2', label: 'EC2' },
          { id: 's3', label: 'S3' },
          { id: 'rds', label: 'RDS' },
          { id: 'lambda', label: 'Lambda' },
        ]),
  ];

  // Auto-switch to 'all' if the selected service was unselected
  useEffect(() => {
    if (
      selectedService !== 'all' &&
      availableServices.length > 0 &&
      !availableServices.some((s) => s.service_id === selectedService)
    ) {
      setSelectedService('all');
    }
  }, [availableServices, selectedService, setSelectedService]);

  // Custom customized dot to highlight anomalies with red pulsing circle
  const CustomizedDot = (props: any) => {
    const { cx, cy, payload } = props;
    if (payload && payload.is_anomaly) {
      return (
        <svg x={cx - 8} y={cy - 8} width={16} height={16} className="overflow-visible">
          <circle cx="8" cy="8" r="8" fill="#ef4444" opacity="0.25" className="animate-ping" />
          <circle cx="8" cy="8" r="5" fill="#dc2626" stroke="#ffffff" strokeWidth="2" />
        </svg>
      );
    }
    return <circle cx={cx} cy={cy} r={3} fill="#ff9900" stroke="#131921" strokeWidth={1.5} />;
  };

  // Custom interactive tooltip according to requirements:
  // Date, Service, Cost, Status, Percentage change, and per-service sum breakdown
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const point: HistoricalDataPoint = payload[0].payload;
      const isAnomaly = point.is_anomaly;

      return (
        <div className="bg-[#131921] text-white p-3.5 rounded-lg shadow-xl border border-slate-700 text-xs min-w-[210px]">
          <div className="flex items-center justify-between border-b border-slate-700 pb-1.5 mb-2">
            <span className="font-bold text-slate-300">{label}</span>
            {isAnomaly ? (
              <span className="px-1.5 py-0.5 rounded bg-red-600 text-white font-extrabold text-[10px] tracking-wide uppercase">
                ANOMALY
              </span>
            ) : (
              <span className="px-1.5 py-0.5 rounded bg-emerald-600/80 text-white font-semibold text-[10px] uppercase">
                NORMAL
              </span>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-slate-400">
              <span>View:</span>
              <span className="text-white font-semibold">
                {selectedService === 'all'
                  ? `Total Cost (${availableServices.length} Selected Services)`
                  : selectedService.toUpperCase()}
              </span>
            </div>

            <div className="flex justify-between text-slate-400 items-baseline">
              <span>{selectedService === 'all' ? 'Total Sum:' : 'Cost:'}</span>
              <span className="text-base font-black text-[#ff9900]">
                {currency}{point.cost.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="flex justify-between text-slate-400">
              <span>Change:</span>
              <span
                className={`font-bold ${
                  Number(point.change_pct) > 0
                    ? isAnomaly
                      ? 'text-red-400'
                      : 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {Number(point.change_pct) > 0 ? '+' : ''}
                {point.change_pct}%
              </span>
            </div>

            {/* Sum breakdown across all selected services */}
            {selectedService === 'all' && availableServices.length > 0 && (
              <div className="mt-2.5 pt-2 border-t border-slate-700/80 space-y-1">
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
                  <Layers className="w-2.5 h-2.5 text-[#ff9900]" />
                  <span>Sum of Selected Services:</span>
                </div>
                {availableServices.map((svc) => {
                  const svcVal = point[svc.service_id];
                  if (svcVal === undefined) return null;
                  return (
                    <div key={svc.service_id} className="flex justify-between text-[11px] text-slate-300">
                      <span className="text-slate-400">{svc.service}:</span>
                      <span className="font-mono text-slate-200">
                        {currency}{Number(svcVal).toLocaleString('en-IN')}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {isAnomaly && (
              <div className="mt-2 pt-1.5 border-t border-slate-700 text-[10px] text-red-300 flex items-center space-x-1">
                <AlertCircle className="w-3 h-3 text-red-400 shrink-0" />
                <span>Statistically elevated above historical baseline</span>
              </div>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col shadow-sm overflow-hidden"
      id="cost-trend-line-graph-section"
    >
      {/* Editorial Header with Title and Pill Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-bold text-lg text-slate-900 tracking-tight" id="cost-trend-title">
              Cost Trend ({currency})
            </h2>
            {selectedService === 'all' && (
              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                Sum of {availableServices.length} Selected Services
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400">
            {selectedService === 'all'
              ? `Graph dynamically calculates the exact total sum of all ${availableServices.length} selected services over time`
              : `Showing dedicated historical trend for ${selectedService.toUpperCase()}`}
          </p>
        </div>

        {/* Filters Group */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Service Selector: Dynamically generated according to our selected services */}
          <div className="flex flex-wrap bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold border border-slate-200">
            {serviceOptions.map((opt) => (
              <button
                key={opt.id}
                id={`service-toggle-${opt.id}`}
                onClick={() => setSelectedService(opt.id)}
                className={`px-2 py-1 rounded transition-all ${
                  selectedService === opt.id
                    ? 'bg-white rounded shadow-xs text-[#131921] font-black'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Period Filter Pills */}
          <div className="flex bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold border border-slate-200">
            {periodOptions.map((opt) => (
              <button
                key={opt.id}
                id={`period-filter-${opt.id}`}
                onClick={() => {
                  setPeriod(opt.id);
                  if (opt.id === 'custom') {
                    setCustomRangeOpen(!customRangeOpen);
                  } else {
                    setCustomRangeOpen(false);
                  }
                }}
                className={`px-2.5 py-1 rounded transition-all ${
                  period === opt.id
                    ? 'bg-white rounded shadow-xs text-[#131921]'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {opt.label.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Custom Date Range Picker */}
      {customRangeOpen && (
        <div className="my-3 p-3 bg-slate-50 rounded-lg border border-slate-200 flex flex-wrap items-center gap-4 text-xs">
          <span className="font-bold text-slate-700">Custom Date Range:</span>
          <div className="flex items-center space-x-2">
            <span className="text-slate-500">From:</span>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="px-2 py-1 bg-white border border-slate-300 rounded text-slate-800"
            />
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-slate-500">To:</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="px-2 py-1 bg-white border border-slate-300 rounded text-slate-800"
            />
          </div>
          <button
            onClick={() => setCustomRangeOpen(false)}
            className="px-3 py-1 bg-[#ff9900] text-slate-950 font-bold rounded hover:bg-[#e68a00]"
          >
            Apply Range
          </button>
        </div>
      )}

      {/* Graph Legend & Status */}
      <div className="flex items-center justify-between py-3 text-xs text-slate-500">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-1 bg-[#ff9900] rounded-full inline-block"></span>
            <span className="font-semibold text-slate-700">
              {selectedService === 'all'
                ? `Total Cost (Sum of ${availableServices.length} Selected Services)`
                : `${selectedService.toUpperCase()} Spend (${currency})`}
            </span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block"></span>
            <span className="font-medium text-slate-600">Detected Cost Anomaly</span>
          </div>
        </div>
        <div className="text-[11px] text-slate-400">
          Showing {data.length} recorded data points
        </div>
      </div>

      {/* Responsive Recharts Line Chart */}
      <div className="w-full h-72 sm:h-80 md:h-96" id="recharts-line-chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 15, right: 25, left: 10, bottom: 10 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis
              dataKey="date"
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
              dy={8}
            />
            <YAxis
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
              tickFormatter={(val) => `${currency}${val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}`}
              dx={-5}
            />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone"
              dataKey="cost"
              stroke="#ff9900"
              strokeWidth={3}
              dot={<CustomDot />}
              activeDot={{ r: 7, fill: '#ff9900', stroke: '#ffffff', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

// Helper for dot
function CustomDot(props: any) {
  const { cx, cy, payload } = props;
  if (payload && payload.is_anomaly) {
    return (
      <svg x={cx - 7} y={cy - 7} width={14} height={14} className="overflow-visible">
        <circle cx="7" cy="7" r="7" fill="#ef4444" opacity="0.3" className="animate-ping" />
        <circle cx="7" cy="7" r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="2" />
      </svg>
    );
  }
  return <circle cx={cx} cy={cy} r={3} fill="#ff9900" stroke="#ffffff" strokeWidth={1} />;
}
