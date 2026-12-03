export interface User {
  id: string;
  full_name: string;
  username: string;
  email: string;
  phone: string;
  location: string;
  created_at: string;
}

export interface AwsCatalogItem {
  id: string;
  name: string;
  code: string;
  category: string;
  description: string;
  defaultRegion: string;
  pricingModel: string;
  baseCostPerDay: number;
}

export interface UserSelectedService {
  service_id: string;
  service_name: string;
  created_at: string;
}

export interface ServiceCostItem {
  service_id: string;
  service: string;
  full_name: string;
  previous_cost: number;
  current_cost: number;
  change_pct: number;
  status: 'Anomaly' | 'Normal';
  currency: string;
}

export interface CostSummary {
  sum_previous: number;
  sum_current: number;
  total_increase: number;
  percentage_increase: number;
  currency: string;
  is_empty: boolean;
}

export interface AnomalyItem {
  id: string;
  user_id: string;
  service_id: string;
  service_name: string;
  detected_at: string;
  previous_cost: number;
  current_cost: number;
  increase: number;
  change_pct: number;
  z_score: number;
  severity: 'HIGH' | 'WARNING' | 'LOW';
  probable_cause: string;
  contributors: Array<{ name: string; score: number }>;
  region: string;
  team: string;
  account?: string;
  tag?: string;
  usage_increase: string;
  deployment_event: string;
}

export type AwsAccountType = 'all' | 'production' | 'development' | 'testing' | 'analytics';

// Normalized CostRecord interface strictly decoupled from Kaggle CSV column names
export interface CostRecord {
  id?: string;
  date: string;
  year: number;
  month: number;
  day?: number;
  cloudProvider?: string;
  account: string;       // normalized account (e.g. 112233445566 or Production)
  project: string;       // e.g. clyro, analytics, customer-portal
  environment: string;   // e.g. prod, dev, staging, test
  businessUnit: string;  // e.g. technology, product, marketing
  department: string;    // e.g. engineering, devops, qa
  costCenter: string;    // e.g. CC-101-TECH
  region: string;        // e.g. us-east-1, ap-south-1
  service: string;       // e.g. Compute, Storage, Database, Networking
  resourceType: string;  // e.g. EC2 Instance, S3 Bucket
  usageQuantity: number; // e.g. 180.5
  usageUnit: string;     // e.g. Hours, GB-Mo
  listCost: number;      // raw list cost
  discountAmount?: number;
  netCost: number;       // actual incurred net cost
  forecastCost: number;  // forecast monthly cost
  budget: number;        // budget amount
  budgetUtilizationPct?: number;
  variance7d: number;    // cost variance 7-day %
  variance30d: number;   // cost variance 30-day %
  anomalyScore: number;  // statistical anomaly score
  isAnomaly: boolean;    // whether flagged as anomaly
  currency: string;      // USD, INR, etc.
  tags: Record<string, string>; // parsed key-value tags
  rawTags?: string;
}

// AWS List Price Record decoupled from user's actual incurred cost
export interface PricingRecord {
  service: string;
  region: string;
  product: string;
  unit: string;
  price: number;
  effectiveDate: string;
  currency: string;
}

export interface TagServiceBreakdown {
  tagName: string;
  tagKey: string;
  totalCost: number;
  services: Record<string, number>;
  region?: string;
  account?: string;
}

export interface PeriodComparisonItem {
  id: string;
  label: string;
  category: 'total' | 'service' | 'tag' | 'region' | 'account';
  previousCost: number;
  currentCost: number;
  absoluteDiff: number;
  percentageDiff: number;
  trend: 'increase' | 'decrease' | 'stable';
}

export interface CostEfficiencyMetric {
  title: string;
  score: number;
  maxScore: number;
  description: string;
  status: 'optimal' | 'good' | 'needs_attention';
}

export interface CostEfficiencyScoreData {
  overallScore: number;
  status: string;
  summary: string;
  metrics: CostEfficiencyMetric[];
  lastCalculated: string;
}

export interface RcaTimelineStep {
  time: string;
  title: string;
  description: string;
  state: 'normal' | 'deployment' | 'usage_surge' | 'cost_spike' | 'sustained';
}

export type ChartType = 'line' | 'bar' | 'stacked_bar' | 'pie';
export type TimeGranularity = 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly';
export type DateRangePreset = 'today' | 'yesterday' | '7d' | '30d' | '3m' | '6m' | '1y' | 'custom';
export type GroupByDimension = 'service' | 'tag' | 'region' | 'account' | 'time';

export interface GraphFilterState {
  account: AwsAccountType;
  tagKey: string;
  tagValue: string;
  service: string;
  region: string;
  dateRange: DateRangePreset;
  timeGranularity: TimeGranularity;
  groupBy: GroupByDimension;
  chartType: ChartType;
  customStartDate?: string;
  customEndDate?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface AiChatMessage {
  id: string;
  sender: 'user' | 'clyro_ai';
  text: string;
  timestamp: string;
  appliedAction?: {
    type: 'UPDATE_GRAPH';
    config: Partial<GraphFilterState>;
    summary: string;
  };
  evidenceDistinction?: {
    evidence: string;
    correlation: string;
    probableCause: string;
  };
}

export interface HistoricalDataPoint {
  date: string;
  full_date: string;
  cost: number;
  total_cost: number;
  ec2?: number;
  s3?: number;
  rds?: number;
  lambda?: number;
  [key: string]: any;
  is_anomaly: boolean;
  anomaly_service?: string | null;
  change_pct: number | string;
  status: string;
}

export interface WhatIfResponse {
  reductionPct: number;
  currentCost: number;
  estimatedCost: number;
  savings: number;
  note: string;
  service_id: string;
  service_name: string;
  currency: string;
  explanation_text: string;
}

export interface ServiceForecastBreakdown {
  service_id: string;
  service_name: string;
  full_name: string;
  current_cost: number;
  predicted_cost: number;
  low: number;
  high: number;
  change_amount: number;
  increase_pct: number;
}

export interface ForecastResponse {
  estimated_range: string;
  low: number;
  high: number;
  expected: number;
  baseline_total: number;
  total_increase: number;
  percentage_increase: number;
  usage_increase_pct: number;
  services_count: number;
  service_breakdown: ServiceForecastBreakdown[];
  currency: string;
  disclaimer: string;
  methodology: string;
}

export interface PriceMonitorItem {
  id: string;
  service_id: string;
  service_name: string;
  region: string;
  pricing_model: string;
  previous_price: number;
  current_price: number;
  change_pct: number;
  last_checked: string;
  status: string;
}

export interface AlertItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  severity: 'HIGH' | 'WARNING' | 'INFO';
  alert_type: 'COST_ANOMALY' | 'PRICE_ALERT';
  is_read: number;
  created_at: string;
}
