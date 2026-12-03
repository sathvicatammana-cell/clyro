import React from 'react';
import { AlertTriangle, Tag, Check, Trash2, ShieldAlert, CheckCheck, BellOff } from 'lucide-react';
import { AlertItem } from '../types';
import { api } from '../services/api';

interface AlertsSectionProps {
  alerts?: AlertItem[];
  onAlertsChanged: () => void;
}

export const AlertsSection: React.FC<AlertsSectionProps> = ({ alerts = [], onAlertsChanged }) => {
  const handleMarkRead = async (id: string) => {
    try {
      await api.markAlertRead(id);
      onAlertsChanged();
    } catch {
      // ignore
    }
  };

  const handleClear = async (id: string) => {
    try {
      await api.clearAlert(id);
      onAlertsChanged();
    } catch {
      // ignore
    }
  };

  const handleClearAll = async () => {
    try {
      await api.clearAllAlerts();
      onAlertsChanged();
    } catch {
      // ignore
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm scroll-mt-20" id="alerts-page-container">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500" id="alerts-page-title">
            Recent Alerts & Notifications
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Real-time notifications triggered by Z-score cost anomaly engines and AWS Price threshold monitoring
          </p>
        </div>

        {alerts.length > 0 && (
          <button
            onClick={handleClearAll}
            id="clear-all-alerts-btn"
            className="inline-flex items-center px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:text-red-600 bg-slate-50 hover:bg-red-50 rounded border border-slate-200 transition-colors"
          >
            <Trash2 className="w-3 h-3 mr-1" />
            Clear All
          </button>
        )}
      </div>

      {alerts.length === 0 ? (
        <div className="text-center py-12 text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
          <BellOff className="w-10 h-10 mx-auto text-slate-400 mb-2" />
          <h4 className="text-sm font-bold text-slate-700">No active alerts</h4>
          <p className="text-xs text-slate-400 mt-0.5">
            You are all caught up! All services and published rates are within normal ranges.
          </p>
        </div>
      ) : (
        <div className="space-y-3" id="alerts-list">
          {alerts.map((alert) => {
            const isHigh = alert.severity === 'HIGH';
            const isWarning = alert.severity === 'WARNING';
            const isPriceAlert = alert.alert_type === 'PRICE_ALERT';

            return (
              <div
                key={alert.id}
                id={`alert-card-${alert.id}`}
                className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  alert.is_read
                    ? 'bg-slate-50/70 border-slate-200 opacity-70'
                    : isHigh
                    ? 'bg-red-50/40 border-red-200 shadow-2xs'
                    : isWarning
                    ? 'bg-amber-50/40 border-amber-200 shadow-2xs'
                    : 'bg-blue-50/40 border-blue-200'
                }`}
              >
                <div className="flex items-start space-x-3.5">
                  <div
                    className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                      isHigh
                        ? 'bg-red-600 text-white'
                        : isWarning
                        ? 'bg-[#ff9900] text-slate-950'
                        : 'bg-blue-600 text-white'
                    }`}
                  >
                    {isPriceAlert ? (
                      <Tag className="w-4 h-4" />
                    ) : (
                      <AlertTriangle className="w-4 h-4" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center space-x-2">
                      <span
                        className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${
                          isPriceAlert
                            ? 'bg-red-100 text-red-700 border border-red-200'
                            : isHigh
                            ? 'bg-red-600 text-white'
                            : 'bg-amber-100 text-amber-900 border border-amber-200'
                        }`}
                      >
                        {isPriceAlert ? '🔴 PRICE ALERT' : isHigh ? '🔴 HIGH' : '🟠 WARNING'}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">{alert.title}</h4>
                      {!alert.is_read && (
                        <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{alert.message}</p>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      {new Date(alert.created_at).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 shrink-0 self-end sm:self-center">
                  {!alert.is_read && (
                    <button
                      onClick={() => handleMarkRead(alert.id)}
                      className="px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-slate-950 bg-white hover:bg-slate-100 rounded-md border border-slate-200 transition-colors flex items-center space-x-1"
                      title="Mark as read"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Mark Read</span>
                    </button>
                  )}
                  <button
                    onClick={() => handleClear(alert.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                    title="Clear alert"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
