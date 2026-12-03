import React from 'react';
import {
  GitCommit,
  Clock,
  Search,
  CheckCircle2,
  AlertOctagon,
  HelpCircle,
  Cpu,
  Layers,
  Building2,
  MapPin,
  TrendingUp,
} from 'lucide-react';
import { RcaTimelineStep, AwsAccountType } from '../types';

interface RootCauseSectionProps {
  account: AwsAccountType;
  accountRatio: number;
}

export const RootCauseSection: React.FC<RootCauseSectionProps> = ({
  account,
  accountRatio,
}) => {
  // 12. Root-Cause Timeline Steps as requested by prompt:
  const timelineSteps: RcaTimelineStep[] = [
    {
      time: '14:00',
      title: 'Normal cost',
      description: 'Baseline compute usage running at expected rate (₹133/hr). No deviation from historical average.',
      state: 'normal',
    },
    {
      time: '14:20',
      title: 'Deployment event',
      description: 'DevOps triggered CI/CD deployment pipeline v2.4.1 for Clyro-Production in ap-south-1 (Mumbai).',
      state: 'deployment',
    },
    {
      time: '14:30',
      title: 'EC2 usage increase',
      description: 'Auto-scaling group provisioned 14 additional c6g.2xlarge compute instances following deploy health check warmup.',
      state: 'usage_surge',
    },
    {
      time: '14:40',
      title: 'Cost spike',
      description: 'Hourly expenditure spiked from ₹133/hr to ₹275/hr. Z-Score jumped to +2.85, crossing anomaly threshold.',
      state: 'cost_spike',
    },
    {
      time: '15:00',
      title: 'High cost continues',
      description: 'Active instance count remains elevated. High compute cost sustained across Mumbai availability zones.',
      state: 'sustained',
    },
  ];

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-6" id="root-cause-section">
      {/* Section 11: ROOT-CAUSE ANALYSIS Header */}
      <div className="border-b border-slate-200 pb-4">
        <div className="flex items-center space-x-2">
          <Search className="w-5 h-5 text-[#FF9900]" />
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            ROOT-CAUSE ANALYSIS
          </h2>
        </div>
        <p className="text-xs text-slate-500 mt-0.5">
          Automated multi-dimensional attribution across AWS Accounts, Tags, Services, Regions, and Deployment events
        </p>
      </div>

      {/* Traced Dimensions Bar */}
      <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-500 block">Traced Account</span>
          <span className="font-bold text-slate-900">Production (1234-5678)</span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-500 block">Traced Tag</span>
          <span className="font-bold text-slate-900">Project: Clyro</span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-500 block">Responsible Team</span>
          <span className="font-bold text-slate-900">Core-Infrastructure</span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-500 block">Primary Service</span>
          <span className="font-bold text-[#FF9900]">Amazon EC2</span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-500 block">Affected Region</span>
          <span className="font-bold text-slate-900">ap-south-1 (Mumbai)</span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-500 block">Correlated Event</span>
          <span className="font-bold text-purple-700">v2.4.1 Deployment</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Col (7 cols): Probable Root Cause & Contribution Ranking */}
        <div className="lg:col-span-7 space-y-4">
          {/* Exact Prompt Required Probable Root Cause Card */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center space-x-1.5">
                <AlertOctagon className="w-4 h-4 text-amber-600" />
                <span>Probable Root Cause</span>
              </span>
              <span className="text-[11px] font-medium text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                Statistical Correlation (High)
              </span>
            </div>
            <p className="text-sm text-slate-800 leading-relaxed font-medium">
              &ldquo;EC2 usage increased significantly in the Clyro-Production environment in the Mumbai region. A deployment event occurred shortly before the increase, making it a correlated event and possible contributing factor.&rdquo;
            </p>
            <div className="text-[11px] text-amber-800/80 italic pt-1 border-t border-amber-200/60 flex items-center space-x-1">
              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Note: Framed as a correlated event and probable contributor based on empirical telemetry timing; not an absolute causal guarantee.</span>
            </div>
          </div>

          {/* Contribution Scores Ranking (Exact 72%, 18%, 10% from prompt) */}
          <div className="border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Ranked Probable Contributors
              </h3>
              <span className="text-[11px] text-slate-500 font-medium">
                (Contribution scores, not guaranteed causal probabilities)
              </span>
            </div>

            <div className="space-y-3">
              {/* Contributor 1 */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-bold text-slate-800">
                    1. Increased EC2 usage (Instance count surge)
                  </span>
                  <span className="font-black text-[#FF9900]">72%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div className="bg-[#FF9900] h-2.5 rounded-full" style={{ width: '72%' }}></div>
                </div>
              </div>

              {/* Contributor 2 */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-bold text-slate-800">
                    2. Deployment-related resource increase (Warmup &amp; canary checks)
                  </span>
                  <span className="font-black text-purple-600">18%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div className="bg-purple-600 h-2.5 rounded-full" style={{ width: '18%' }}></div>
                </div>
              </div>

              {/* Contributor 3 */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-bold text-slate-800">
                    3. Other contributing usage (Network egress &amp; EBS I/O)
                  </span>
                  <span className="font-black text-slate-600">10%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div className="bg-slate-500 h-2.5 rounded-full" style={{ width: '10%' }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col (5 cols): 12. ROOT-CAUSE TIMELINE */}
        <div className="lg:col-span-5 border border-slate-200 rounded-lg p-4 space-y-3 bg-slate-50/50" id="root-cause-timeline-section">
          <div className="flex items-center space-x-2 border-b border-slate-200 pb-2.5">
            <Clock className="w-4 h-4 text-[#FF9900]" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              ROOT-CAUSE TIMELINE
            </h3>
          </div>

          <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-300">
            {timelineSteps.map((step, idx) => {
              let dotColor = 'bg-slate-400';
              let badgeStyle = 'text-slate-700 bg-slate-100';

              if (step.state === 'normal') {
                dotColor = 'bg-emerald-500';
                badgeStyle = 'text-emerald-700 bg-emerald-50';
              } else if (step.state === 'deployment') {
                dotColor = 'bg-purple-600';
                badgeStyle = 'text-purple-700 bg-purple-50';
              } else if (step.state === 'usage_surge') {
                dotColor = 'bg-[#FF9900]';
                badgeStyle = 'text-[#FF9900] bg-amber-50';
              } else if (step.state === 'cost_spike') {
                dotColor = 'bg-red-600 ring-4 ring-red-100';
                badgeStyle = 'text-red-700 bg-red-50 font-bold';
              } else if (step.state === 'sustained') {
                dotColor = 'bg-red-500';
                badgeStyle = 'text-red-700 bg-red-50';
              }

              return (
                <div key={idx} className="relative group">
                  {/* Timeline bullet dot */}
                  <div
                    className={`absolute -left-6 top-1 w-3 h-3 rounded-full border-2 border-white shadow-xs ${dotColor}`}
                  ></div>

                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-slate-800">
                        {step.time}
                      </span>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded ${badgeStyle}`}>
                        {step.title}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
