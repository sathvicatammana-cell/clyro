import { AWS_SERVICES_CATALOG } from './awsData.js';

export interface AnomalyRecord {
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
  usage_increase: string;
  deployment_event: string;
}

export function calculateZScore(current: number, history: number[]): { zScore: number; mean: number; stdDev: number } {
  if (!history || history.length === 0) {
    return { zScore: 0, mean: current, stdDev: 0 };
  }
  const mean = history.reduce((acc, val) => acc + val, 0) / history.length;
  if (history.length === 1) {
    return { zScore: 0, mean, stdDev: 0 };
  }
  const variance = history.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / (history.length - 1);
  const stdDev = Math.sqrt(variance);

  const zScore = stdDev > 0 ? (current - mean) / stdDev : 0;
  return { zScore: parseFloat(zScore.toFixed(2)), mean: parseFloat(mean.toFixed(2)), stdDev: parseFloat(stdDev.toFixed(2)) };
}

export function generateRootCauseExplanation(serviceName: string, region: string, team: string, changePct: number): {
  explanation: string;
  contributors: Array<{ name: string; score: number }>;
  deploymentEvent: string;
  usageIncrease: string;
} {
  const usageVal = Math.round(changePct * 0.85);
  const deploymentEvent = 'Release v2.4.0 deployed 3 hours prior to the cost elevation';
  const usageIncrease = `${usageVal}% compute & I/O throughput increase`;

  const explanation = `${serviceName} spending increased significantly compared with the historical baseline. The largest contribution came from increased compute usage in the ${region} region. A deployment event occurred shortly before the increase, making it a possible contributing factor. This should be treated as a probable cause rather than confirmed causation.`;

  const contributors = [
    { name: `Increased ${serviceName} resource utilization in ${region}`, score: 72 },
    { name: `Deployment-related capacity scaling (${deploymentEvent.split(' ')[0]})`, score: 18 },
    { name: `Cross-AZ network transfer and auxiliary telemetry`, score: 10 },
  ];

  return {
    explanation,
    contributors,
    deploymentEvent,
    usageIncrease,
  };
}

export function predictNextMonthCost(historicalMonthlyCosts: number[]): {
  low: number;
  high: number;
  expected: number;
  method: string;
} {
  if (!historicalMonthlyCosts || historicalMonthlyCosts.length === 0) {
    return { low: 11000, high: 13500, expected: 12250, method: 'Moving Average Baseline' };
  }

  const n = historicalMonthlyCosts.length;
  // Simple linear regression (y = mx + b)
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;

  historicalMonthlyCosts.forEach((y, i) => {
    const x = i + 1;
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
  });

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX || 1);
  const intercept = (sumY - slope * sumX) / n;

  const nextX = n + 1;
  const rawExpected = slope * nextX + intercept;
  const recent3Avg = historicalMonthlyCosts.slice(-3).reduce((a, b) => a + b, 0) / Math.min(3, n);

  // Blend regression and 3-month moving average
  const expected = Math.max(1000, Math.round((rawExpected * 0.6) + (recent3Avg * 0.4)));
  const varianceFactor = 0.08;
  const low = Math.round(expected * (1 - varianceFactor));
  const high = Math.round(expected * (1 + varianceFactor));

  return {
    low,
    high,
    expected,
    method: 'Linear Regression & Weighted 3-Month Moving Average',
  };
}

export function calculateWhatIfSavings(currentCost: number, reductionPct: number): {
  reductionPct: number;
  currentCost: number;
  estimatedCost: number;
  savings: number;
  note: string;
} {
  const reduction = Math.max(0, Math.min(100, reductionPct));
  const estimatedCost = Math.round(currentCost * (1 - reduction / 100));
  const savings = currentCost - estimatedCost;

  return {
    reductionPct: reduction,
    currentCost,
    estimatedCost,
    savings,
    note: 'This is an estimate, not a guaranteed saving.',
  };
}
