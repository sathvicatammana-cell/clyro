import React from 'react';
import { AlertTriangle, ShieldCheck, CheckCircle2, TrendingUp, Cpu, Server } from 'lucide-react';
import { AnomalyItem, AwsAccountType } from '../types';

interface AnomalyAlertCardProps {
  anomalies?: AnomalyItem[];
  hasAnomaly: boolean;
  account: AwsAccountType;
  accountRatio?: number;
}

export const AnomalyAlertCard: React.FC<AnomalyAlertCardProps> = ({
  anomalies = [],
  hasAnomaly,
  account,
  accountRatio = 1.0,
}) => {
  if (!hasAnomaly || !anomalies || anomalies.length === 0) {
    return (
      <section className="bg-white rounded-lg border border-emerald-200 p-6 shadow-xs flex items-center space-x-4" id="anomaly-detection-section">
        <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
            ANOMALY DETECTION: ALL SERVICES NORMAL
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Statistical anomaly detection active (|Z| &gt; 2.0). All monitored AWS services in {account === 'all' ? 'All Accounts' : account} are currently within normal baseline tolerances.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-white rounded-lg border border-red-200 shadow-xs p-6 space-y-4" id="anomaly-detection-section">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-red-100 pb-3">
        <div className="flex items-center space-x-2.5">
          <div className="p-1.5 bg-red-600 text-white rounded">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 uppercase tracking-wide">
              10. ANOMALY DETECTION
            </h2>
            <p className="text-xs text-slate-500">
              {anomalies.length} statistically significant cost spike(s) detected (|Z| &ge; 2.0)
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="bg-red-100 text-red-800 text-xs font-bold px-2.5 py-1 rounded-full uppercase border border-red-200">
            High Severity Alert
          </span>
          <span className="text-xs font-mono bg-slate-100 px-2 py-1 rounded text-slate-700 border border-slate-200 font-semibold">
            Threshold: |Z| &gt; 2.0
          </span>
        </div>
      </div>

      {/* Grid of Anomalies Detected */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {anomalies.map((anom) => {
          const ratio = accountRatio || 1.0;
          const scaledIncrease = Math.round((anom.increase ?? 0) * ratio);
          const scaledCurrent = Math.round((anom.current_cost ?? 0) * ratio);
          const scaledPrevious = Math.round((anom.previous_cost ?? 0) * ratio);

          return (
            <div
              key={anom.id || anom.service_id}
              className="bg-red-50/70 border border-red-200 rounded-lg p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Server className="w-4 h-4 text-red-600" />
                  <span className="text-sm font-bold text-slate-900">
                    {anom.service_name}
                  </span>
                </div>
                <span className="text-xs font-mono font-bold bg-white text-red-700 px-2 py-0.5 rounded border border-red-200">
                  Z-Score: +{anom.z_score}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 bg-white/80 p-2.5 rounded border border-red-100 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase">Previous Cost</span>
                  <span className="font-semibold text-slate-800">₹{(scaledPrevious ?? 0).toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase">Current Cost</span>
                  <span className="font-bold text-slate-900">₹{(scaledCurrent ?? 0).toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase">Net Spike</span>
                  <span className="font-bold text-red-600">
                    +{anom.change_pct}% (+₹{(scaledIncrease ?? 0).toLocaleString('en-IN')})
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-600 pt-1">
                <span>
                  Region: <strong className="text-slate-800">{anom.region}</strong>
                </span>
                <span>
                  Scope: <strong className="text-slate-800">{anom.account || 'Production (prod-vpc)'}</strong>
                </span>
                <span>
                  Team: <strong className="text-slate-800">{anom.team}</strong>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
