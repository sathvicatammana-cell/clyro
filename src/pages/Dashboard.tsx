import React, { useState, useEffect, useMemo } from 'react';
import { PlusCircle, RefreshCw, Layers, ShieldAlert, Cpu } from 'lucide-react';
import {
  User,
  AwsCatalogItem,
  UserSelectedService,
  ServiceCostItem,
  CostSummary,
  AnomalyItem,
  HistoricalDataPoint,
  AlertItem,
  AwsAccountType,
  CostRecord,
} from '../types';
import { api } from '../services/api';
import { loadDatasets, getCachedCostRecords, getDatasetMetadata } from '../services/datasetService';
import {
  computeServiceCostItems,
  computeCostSummary,
  detectAnomalies,
  aggregateCostByTime,
} from '../services/analyticsEngine';

// Components in exact requested order
import { Header } from '../components/Header';
import { AccountSelectorBar } from '../components/AccountSelectorBar';
import { OverviewHeaderBar } from '../components/OverviewHeaderBar';
import { ServiceCostTable } from '../components/ServiceCostTable';
import { CostSummaryCards } from '../components/CostSummaryCards';
import { CostAnalyticsSection } from '../components/CostAnalyticsSection';
import { TagServiceAnalysis } from '../components/TagServiceAnalysis';
import { CostComparisonSection } from '../components/CostComparisonSection';
import { AnomalyAlertCard } from '../components/AnomalyAlertCard';
import { RootCauseSection } from '../components/RootCauseSection';
import { WhatIfSection } from '../components/WhatIfSection';
import { PredictionSection } from '../components/PredictionSection';
import { CostEfficiencySection } from '../components/CostEfficiencySection';
import { PriceMonitorSection } from '../components/PriceMonitorSection';
import { AlertsSection } from '../components/AlertsSection';
import { ReportGeneratorSection } from '../components/ReportGeneratorSection';
import { ClyroAiChatbot } from '../components/ClyroAiChatbot';

// Modals
import { AddServicesModal } from '../components/AddServicesModal';
import { ProfileModal } from '../components/ProfileModal';
import { AwsModeModal } from '../components/AwsModeModal';

interface DashboardProps {
  user: User;
  onLogout: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  // Modals
  const [isAddServicesOpen, setIsAddServicesOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAwsConfigOpen, setIsAwsConfigOpen] = useState(false);

  // Global Multi-Account State
  const [selectedAccount, setSelectedAccount] = useState<AwsAccountType>('all');

  // Account spend ratio scaling factor
  const accountRatio = useMemo(() => {
    switch (selectedAccount) {
      case 'production':
        return 0.65;
      case 'development':
        return 0.16;
      case 'testing':
        return 0.11;
      case 'analytics':
        return 0.08;
      case 'all':
      default:
        return 1.0;
    }
  }, [selectedAccount]);

  // Data states
  const [costRecords, setCostRecords] = useState<CostRecord[]>([]);
  const [catalog, setCatalog] = useState<AwsCatalogItem[]>([]);
  const [selectedServices, setSelectedServices] = useState<UserSelectedService[]>([]);
  const [costItems, setCostItems] = useState<ServiceCostItem[]>([]);
  const [costSummary, setCostSummary] = useState<CostSummary>({
    sum_previous: 8000,
    sum_current: 11040,
    total_increase: 3040,
    percentage_increase: 38,
    currency: '₹',
  });
  const [anomalies, setAnomalies] = useState<AnomalyItem[]>([]);
  const [hasAnomaly, setHasAnomaly] = useState(true);

  // Line Graph State
  const [historicalData, setHistoricalData] = useState<HistoricalDataPoint[]>([]);

  // Alerts State
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [unreadAlertCount, setUnreadAlertCount] = useState<number>(0);

  // Loading indicator
  const [loading, setLoading] = useState(true);

  // Load all initial data from Kaggle Dataset and supplementary API
  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // 1. Fetch & normalize Kaggle Cloud Budget Dataset
      const { costRecords: records } = await loadDatasets();
      setCostRecords(records);

      // 2. Derive analytics directly from normalized Kaggle data
      const calculatedServices = computeServiceCostItems(records);
      const calculatedSummary = computeCostSummary(records);
      const calculatedAnomalies = detectAnomalies(records);
      const calculatedHistory = aggregateCostByTime(records, 'daily');

      setCostItems(calculatedServices);
      setCostSummary(calculatedSummary);
      setAnomalies(calculatedAnomalies);
      setHasAnomaly(calculatedAnomalies.length > 0);
      setHistoricalData(calculatedHistory);

      // 3. Supplementary user configuration and alerts from backend
      try {
        const [catList, selList, alertsRes] = await Promise.all([
          api.getCatalogServices().catch(() => []),
          api.getSelectedServices().catch(() => []),
          api.getAlerts().catch(() => ({ alerts: [], unread_count: 0 })),
        ]);

        if (catList && catList.length > 0) setCatalog(catList);
        if (selList && selList.length > 0) setSelectedServices(selList);
        if (alertsRes && alertsRes.alerts) {
          setAlerts(alertsRes.alerts);
          setUnreadAlertCount(alertsRes.unread_count || 0);
        }
      } catch (e) {
        console.warn('API supplementary data loaded with fallbacks');
      }
    } catch (err) {
      console.error('Error loading Kaggle dataset into dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleAlertsChanged = async () => {
    try {
      const alertsRes = await api.getAlerts();
      setAlerts(alertsRes.alerts || []);
      setUnreadAlertCount(alertsRes.unread_count || 0);
    } catch (err) {
      console.error(err);
    }
  };

  // Dynamically scale summary for selected account
  const activeSummary = useMemo(() => {
    return {
      sum_previous: Math.round(costSummary.sum_previous * accountRatio),
      sum_current: Math.round(costSummary.sum_current * accountRatio),
      total_increase: Math.round(costSummary.total_increase * accountRatio),
      percentage_increase: costSummary.percentage_increase,
      currency: costSummary.currency,
    };
  }, [costSummary, accountRatio]);

  // Dynamically scale cost items for selected account
  const activeCostItems = useMemo(() => {
    return (costItems || []).map((item) => ({
      ...item,
      previous_cost: Math.round((item.previous_cost || 0) * accountRatio),
      current_cost: Math.round((item.current_cost || 0) * accountRatio),
    }));
  }, [costItems, accountRatio]);

  return (
    <div className="min-h-screen bg-[#f3f4f6] text-slate-900 flex flex-col" id="clyro-dashboard-root">
      {/* 1. CLYRO Header (without tabs, with alerts popover & profile actions) */}
      <Header
        user={user}
        alerts={alerts}
        unreadAlertCount={unreadAlertCount}
        onAlertsChanged={handleAlertsChanged}
        onLogout={onLogout}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenAwsConfig={() => setIsAwsConfigOpen(true)}
        onOpenAddServices={() => setIsAddServicesOpen(true)}
        onScrollToAlerts={() => {
          const el = document.getElementById('alerts-page-container');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />

      {/* Main Single-Page Scrollable Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full space-y-6">
        {/* 2. Add Services / Multi-Account Selector Bar */}
        <AccountSelectorBar
          selectedAccount={selectedAccount}
          onSelectAccount={setSelectedAccount}
          onOpenAddServices={() => setIsAddServicesOpen(true)}
          onOpenAwsConfig={() => setIsAwsConfigOpen(true)}
          servicesCount={activeCostItems.length}
          totalCost={activeSummary.sum_current}
          currency={activeSummary.currency || '₹'}
        />

        {/* 3. Overview Header Bar (Total Spend, Daily Avg, Forecast, Anomaly Status) */}
        <OverviewHeaderBar
          user={user}
          servicesCount={activeCostItems.length}
          totalSpend={activeSummary.sum_current}
          anomalyCount={anomalies.length}
          activeAccount={selectedAccount}
        />

        {/* 4. Service Table (Selected AWS Services) */}
        <ServiceCostTable
          items={activeCostItems}
          isEmpty={activeCostItems.length === 0}
          onOpenAddServices={() => setIsAddServicesOpen(true)}
          onSelectServiceForTrend={(svcId) => {
            const el = document.getElementById('cost-analytics-section');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
          selectedServiceTrend="all"
        />

        {/* 5. Cost Summary Cards */}
        <CostSummaryCards summary={activeSummary} />

        {/* 6. Analytics Filters & 7. Main Line Graph (Combined inside CostAnalyticsSection) */}
        <CostAnalyticsSection
          account={selectedAccount}
          accountRatio={accountRatio}
          availableServices={activeCostItems}
          costRecords={costRecords}
        />

        {/* 8. Tag & Service Analysis */}
        <TagServiceAnalysis
          account={selectedAccount}
          accountRatio={accountRatio}
          costRecords={costRecords}
        />

        {/* 9. Period Comparison (Cost Comparison: August vs September, This Month vs Last Month) */}
        <CostComparisonSection
          account={selectedAccount}
          accountRatio={accountRatio}
          costRecords={costRecords}
        />

        {/* 10. Anomaly Detection (Statistical Z-scores |Z| > 2.0 status) */}
        <AnomalyAlertCard
          anomalies={anomalies}
          hasAnomaly={hasAnomaly}
          account={selectedAccount}
          accountRatio={accountRatio}
        />

        {/* 11. Root-Cause Analysis & 12. Root-Cause Timeline */}
        <RootCauseSection
          account={selectedAccount}
          accountRatio={accountRatio}
        />

        {/* 13. What-If Analysis Simulator & 14. Future Cost Forecast */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="simulation-panels-grid">
          <WhatIfSection
            availableServices={activeCostItems}
            activeAccount={selectedAccount}
            accountRatio={accountRatio}
            costRecords={costRecords}
          />
          <PredictionSection
            costItems={activeCostItems}
            activeAccount={selectedAccount}
            accountRatio={accountRatio}
            costRecords={costRecords}
          />
        </div>

        {/* 15. Cost Efficiency Score (82/100) */}
        <CostEfficiencySection
          account={selectedAccount}
          anomalyCount={anomalies.length}
        />

        {/* 16. Price Monitor */}
        <PriceMonitorSection onAlertGenerated={handleAlertsChanged} />

        {/* 17. Alerts */}
        <AlertsSection alerts={alerts} onAlertsChanged={handleAlertsChanged} />

        {/* 18. Report Generator (PDF, CSV, Excel) */}
        <ReportGeneratorSection
          account={selectedAccount}
          accountRatio={accountRatio}
          costRecords={costRecords}
        />
      </main>

      {/* 19. CLYRO AI (Floating Chatbot Widget in Bottom Right) */}
      <ClyroAiChatbot
        activeAccount={selectedAccount}
        accountRatio={accountRatio}
        costRecords={costRecords}
      />

      {/* Modals */}
      <AddServicesModal
        isOpen={isAddServicesOpen}
        onClose={() => setIsAddServicesOpen(false)}
        catalog={catalog}
        selectedServices={selectedServices}
        onServicesUpdated={loadDashboardData}
      />

      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        user={user}
      />

      <AwsModeModal
        isOpen={isAwsConfigOpen}
        onClose={() => setIsAwsConfigOpen(false)}
        user={user}
        onSaved={loadDashboardData}
      />
    </div>
  );
};
