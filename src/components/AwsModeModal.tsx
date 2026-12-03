import React, { useState } from 'react';
import { X, Server, RefreshCw, Key, ShieldCheck, Check, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

interface AwsModeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDemoReset: () => void;
}

export const AwsModeModal: React.FC<AwsModeModalProps> = ({ isOpen, onClose, onDemoReset }) => {
  const [resetting, setResetting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleReset = async () => {
    try {
      setResetting(true);
      setMessage(null);
      await api.resetDemoData();
      setMessage('Demo synthetic 12-month data successfully re-seeded with intentional anomalies!');
      onDemoReset();
    } catch (err: any) {
      setMessage('Failed to reset demo data: ' + err.message);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      id="aws-config-modal-backdrop"
    >
      <div
        className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        id="aws-config-modal-content"
      >
        <div className="bg-[#131921] text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Server className="w-5 h-5 text-[#ff9900]" />
            <h3 className="text-base font-bold text-white tracking-tight">
              AWS Integration & Demo Mode
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs text-slate-700">
          {/* Active Mode Status */}
          <div className="p-3.5 bg-amber-50 rounded-lg border border-amber-200 flex items-start space-x-3">
            <div className="w-2.5 h-2.5 rounded-full bg-[#ff9900] mt-1 shrink-0 animate-pulse"></div>
            <div>
              <span className="font-extrabold text-slate-900 text-sm block">
                Active Mode: DEMO DATA
              </span>
              <p className="text-slate-600 text-[11px] mt-0.5 leading-relaxed">
                CLYRO is currently running with realistic 12-month synthetic AWS expenditure metrics, normal daily variations, and intentional seeded cost anomalies across EC2, S3, RDS, and Lambda.
              </p>
            </div>
          </div>

          {/* Architecture Details */}
          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 uppercase text-[11px] tracking-wider">
              Real AWS Cost Explorer Architecture
            </h4>
            <p className="text-slate-500 leading-relaxed">
              When production AWS credentials are provided via server environment variables (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`), the backend dynamically routes queries to:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-600">
              <li><strong className="text-slate-800">AWS Cost Explorer API</strong> (GetCostAndUsage)</li>
              <li><strong className="text-slate-800">AWS Price List API</strong> (GetProducts, RateCard queries)</li>
              <li><strong className="text-slate-800">Amazon CloudWatch</strong> (Metric alarms & resource telemetry)</li>
            </ul>
            <p className="text-[11px] text-slate-400 italic">
              * AWS credentials are kept strictly server-side and never exposed to the frontend browser bundle.
            </p>
          </div>

          {message && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg font-medium">
              {message}
            </div>
          )}

          {/* Reset Demo Data Action */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <div>
              <p className="font-bold text-slate-900">Reset Synthetic Data</p>
              <p className="text-[11px] text-slate-500">Re-generate fresh 365-day dataset & anomalies</p>
            </div>
            <button
              onClick={handleReset}
              disabled={resetting}
              id="reset-demo-data-btn"
              className="px-3 py-1.5 rounded-lg bg-[#ff9900] hover:bg-[#e68a00] text-slate-950 font-bold flex items-center space-x-1.5 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
              <span>{resetting ? 'Resetting...' : 'Reset Demo'}</span>
            </button>
          </div>
        </div>

        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 text-right">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-bold rounded-lg bg-slate-800 text-white hover:bg-slate-900"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
