import React from 'react';
import { Layers, Plus, Building2, Globe, ShieldCheck, Database, Calendar } from 'lucide-react';
import { AwsAccountType } from '../types';

interface AccountSelectorBarProps {
  selectedAccount: AwsAccountType;
  onSelectAccount: (account: AwsAccountType) => void;
  onOpenAddServices: () => void;
  onOpenAwsConfig?: () => void;
  servicesCount?: number;
  totalCost?: number;
  currency?: string;
}

export const ACCOUNTS_CONFIG: Record<
  AwsAccountType,
  { label: string; id: string; env: string; color: string; ratio: number }
> = {
  all: {
    label: 'All Accounts (Consolidated)',
    id: 'AWS Organizations (4 linked accounts)',
    env: 'Enterprise Multi-Account',
    color: 'bg-slate-800 text-white',
    ratio: 1.0,
  },
  production: {
    label: 'Production Account',
    id: '1234-5678-9012 (prod-vpc-main)',
    env: 'Production Workload',
    color: 'bg-red-50 text-red-700 border-red-200',
    ratio: 0.65,
  },
  development: {
    label: 'Development Account',
    id: '9876-5432-1098 (dev-sandbox)',
    env: 'Development & QA',
    color: 'bg-blue-50 text-blue-700 border-blue-200',
    ratio: 0.16,
  },
  testing: {
    label: 'Testing Account',
    id: '5544-3322-1100 (test-staging)',
    env: 'CI/CD Automated Testing',
    color: 'bg-amber-50 text-amber-700 border-amber-200',
    ratio: 0.11,
  },
  analytics: {
    label: 'Analytics Account',
    id: '7788-9900-1122 (data-lake)',
    env: 'Big Data & ML Pipeline',
    color: 'bg-purple-50 text-purple-700 border-purple-200',
    ratio: 0.08,
  },
};

export const AccountSelectorBar: React.FC<AccountSelectorBarProps> = ({
  selectedAccount,
  onSelectAccount,
  onOpenAddServices,
  onOpenAwsConfig,
  servicesCount = 0,
  totalCost = 0,
  currency = '₹',
}) => {
  const currentConfig = ACCOUNTS_CONFIG[selectedAccount] || ACCOUNTS_CONFIG.all;

  return (
    <section className="bg-white border-b border-slate-200 py-3.5 px-4 sm:px-6 lg:px-8 shadow-xs" id="aws-accounts-bar">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Left: AWS Account Selector */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
            <Building2 className="w-4 h-4 text-[#FF9900]" />
            <span>AWS ACCOUNT:</span>
          </div>

          <div className="relative inline-block">
            <select
              id="aws-account-selector"
              value={selectedAccount}
              onChange={(e) => onSelectAccount(e.target.value as AwsAccountType)}
              className="appearance-none bg-slate-100 hover:bg-slate-200/80 border border-slate-300 text-slate-900 text-sm font-bold rounded-md px-3.5 py-1.5 pr-8 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
            >
              <option value="all">All Accounts (Consolidated)</option>
              <option value="production">Production (1234-5678-9012)</option>
              <option value="development">Development (9876-5432-1098)</option>
              <option value="testing">Testing (5544-3322-1100)</option>
              <option value="analytics">Analytics (7788-9900-1122)</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-600">
              <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
              </svg>
            </div>
          </div>

          <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-xs font-medium text-slate-600 bg-slate-100 border border-slate-200">
            {currentConfig.id}
          </span>
        </div>

        {/* Right: + Add Services and Account Quick Metadata */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          <div className="flex items-center space-x-4 text-xs text-slate-600">
            <div className="flex items-center space-x-1.5">
              <Database className="w-3.5 h-3.5 text-slate-400" />
              <span>{servicesCount} Services Monitored</span>
            </div>
            <div className="flex items-center space-x-1.5 hidden sm:flex">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <span>ap-south-1 (Mumbai)</span>
            </div>
            <div className="font-bold text-slate-900">
              {currency}{(totalCost ?? 0).toLocaleString('en-IN')}
            </div>
          </div>

          <button
            onClick={onOpenAddServices}
            id="bar-add-services-btn"
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-bold rounded-md bg-[#FF9900] hover:bg-[#e68a00] text-[#131921] transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add Services</span>
          </button>
        </div>
      </div>
    </section>
  );
};
