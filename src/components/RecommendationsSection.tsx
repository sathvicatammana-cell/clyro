import React from 'react';
import { Lightbulb, Cpu, HardDrive, ShieldCheck, AlertCircle, ArrowRight, DollarSign } from 'lucide-react';

export const RecommendationsSection: React.FC = () => {
  const recommendations = [
    {
      id: 'rec-1',
      category: 'Idle Resources',
      icon: <Cpu className="w-5 h-5 text-amber-500" />,
      title: 'Idle EC2 Instance Detected',
      details: '1 EC2 instance (t3.xlarge in ap-south-1) appears idle with <5% average CPU utilization over the past 14 days.',
      action: 'Downsize to t3.medium or configure auto-stop during non-business hours.',
      estimatedSavings: '₹1,400 / month',
    },
    {
      id: 'rec-2',
      category: 'Reserved Instances',
      icon: <ShieldCheck className="w-5 h-5 text-blue-500" />,
      title: 'Switch Steady-State Workload to 1-Year Reserved Instance',
      details: 'Baseline compute workload has remained consistent for 9 months. Purchasing a 1-year No-Upfront Savings Plan yields ~30% discount over On-Demand rates.',
      action: 'Purchase 1-Year EC2 Instance Savings Plan.',
      estimatedSavings: '₹1,800 / month',
    },
    {
      id: 'rec-3',
      category: 'Storage Optimization',
      icon: <HardDrive className="w-5 h-5 text-emerald-500" />,
      title: 'Move Infrequently Accessed S3 Objects to S3 Glacier',
      details: 'Approx. 450 GB of S3 Standard data has had zero read operations in over 90 days.',
      action: 'Create S3 Lifecycle Rule to transition objects >90 days to Glacier Flexible Retrieval.',
      estimatedSavings: '₹550 / month',
    },
  ];

  const totalEstimatedSavings = '₹3,750';

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6" id="recommendations-page-container">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-lg bg-amber-50 text-[#ff9900]">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight uppercase" id="recommendations-title">
              ARCHITECTURAL COST RECOMMENDATIONS
            </h3>
            <p className="text-xs text-slate-500">
              Actionable optimization insights derived from infrastructure utilization patterns
            </p>
          </div>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-lg text-right">
          <p className="text-[10px] font-bold uppercase text-emerald-800 tracking-wider">
            Potential Monthly Savings
          </p>
          <p className="text-xl font-black text-emerald-700">{totalEstimatedSavings}</p>
        </div>
      </div>

      {/* Recommendations Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5" id="recommendations-cards-grid">
        {recommendations.map((rec) => (
          <div
            key={rec.id}
            id={rec.id}
            className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between hover:bg-white hover:shadow-md transition-all"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 bg-white rounded-lg border border-slate-200 shadow-2xs">
                  {rec.icon}
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-200/80 text-slate-700">
                  {rec.category}
                </span>
              </div>

              <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
                {rec.title}
              </h4>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                {rec.details}
              </p>

              <div className="mt-3 p-2.5 bg-white rounded-lg border border-slate-200 text-xs">
                <span className="font-bold text-slate-700 block text-[11px] uppercase tracking-wide">
                  Suggested Action:
                </span>
                <span className="text-slate-600 text-[11px] mt-0.5 block">
                  {rec.action}
                </span>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold">
                  ESTIMATED SAVINGS
                </span>
                <span className="text-sm font-black text-emerald-700">
                  {rec.estimatedSavings}
                </span>
              </div>
              <span className="text-xs text-[#ff9900] font-bold flex items-center">
                Review <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Mandatory Disclaimer from Section 30 */}
      <div className="mt-6 p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start space-x-2">
        <AlertCircle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <p className="italic text-[11px]">
          &ldquo;Recommendations are based on historical usage analysis and should be verified before making architectural changes.&rdquo;
        </p>
      </div>
    </div>
  );
};
