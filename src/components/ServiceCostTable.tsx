import React from 'react';
import { TrendingUp, TrendingDown, AlertOctagon, CheckCircle2, PlusCircle, Server } from 'lucide-react';
import { ServiceCostItem } from '../types';

interface ServiceCostTableProps {
  items?: ServiceCostItem[];
  isEmpty?: boolean;
  onOpenAddServices: () => void;
  onSelectServiceForTrend?: (serviceId: string) => void;
  selectedServiceTrend?: string;
}

export const ServiceCostTable: React.FC<ServiceCostTableProps> = ({
  items = [],
  isEmpty = false,
  onOpenAddServices,
  onSelectServiceForTrend,
  selectedServiceTrend,
}) => {
  if (isEmpty || !items || items.length === 0) {
    return (
      <div
        className="bg-white rounded-xl border border-slate-200 p-8 text-center shadow-xs"
        id="service-cost-table-empty-state"
      >
        <div className="w-12 h-12 rounded-full bg-amber-50 text-[#ff9900] mx-auto flex items-center justify-center mb-3">
          <Server className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-800">No AWS services selected.</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-5">
          Select the active AWS services in your infrastructure to start tracking compute spend, cost changes, and Z-score anomalies.
        </p>
        <button
          onClick={onOpenAddServices}
          id="empty-state-add-services-btn"
          className="inline-flex items-center px-4 py-2 text-sm font-bold rounded-lg bg-[#ff9900] hover:bg-[#e68a00] text-slate-950 transition-colors shadow-xs"
        >
          <PlusCircle className="w-4 h-4 mr-2" />
          + Add Services
        </button>
      </div>
    );
  }

  return (
    <div
      className="bg-white border border-slate-200 rounded-lg overflow-hidden shrink-0 shadow-sm"
      id="selected-aws-services-table-container"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse" id="service-cost-table">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="p-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider">SERVICE</th>
              <th className="p-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider text-right">PREVIOUS</th>
              <th className="p-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider text-right">CURRENT</th>
              <th className="p-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider text-right">CHANGE</th>
              <th className="p-3 font-semibold text-slate-500 uppercase text-[10px] tracking-wider text-right">STATUS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => {
              const isAnomaly = item.status === 'Anomaly' || item.change_pct >= 25;
              const isIncrease = item.change_pct > 0;
              const isSelectedInGraph = selectedServiceTrend === item.service_id;

              return (
                <tr
                  key={item.service_id}
                  id={`cost-row-${item.service_id}`}
                  onClick={() => onSelectServiceForTrend && onSelectServiceForTrend(item.service_id)}
                  className={`hover:bg-slate-50 transition-colors cursor-pointer ${
                    isSelectedInGraph ? 'bg-amber-50/50' : ''
                  }`}
                  title="Click to view dedicated trend in Line Graph"
                >
                  <td className="p-3 font-medium text-slate-900">
                    <div className="flex items-center space-x-1.5">
                      <span className="font-bold">{item.service}</span>
                      <span className="text-[11px] text-slate-400 hidden sm:inline">
                        ({item.full_name || item.service})
                      </span>
                    </div>
                  </td>

                  <td className="p-3 text-right text-slate-600 font-medium">
                    {item.currency || '₹'}{(item.previous_cost ?? 0).toLocaleString('en-IN')}
                  </td>

                  <td className="p-3 text-right text-slate-900 font-semibold">
                    {item.currency || '₹'}{(item.current_cost ?? 0).toLocaleString('en-IN')}
                  </td>

                  <td className="p-3 text-right font-bold">
                    <span
                      className={
                        isIncrease
                          ? isAnomaly
                            ? 'text-red-600'
                            : 'text-amber-700'
                          : 'text-green-600'
                      }
                    >
                      {isIncrease ? '+' : ''}
                      {item.change_pct}%
                    </span>
                  </td>

                  <td className="p-3 text-right">
                    {isAnomaly ? (
                      <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded text-[10px] font-bold uppercase inline-block">
                        Anomaly
                      </span>
                    ) : (
                      <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded text-[10px] font-bold uppercase inline-block">
                        Normal
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
