// Script to generate the comprehensive Kaggle Cloud Budget Dataset CSV
import fs from 'fs';
import path from 'path';

const services = [
  { name: 'Compute', resourceType: 'EC2 Instance', unit: 'Hours', baseQty: 180, baseRate: 0.85 },
  { name: 'Storage', resourceType: 'S3 Bucket', unit: 'GB-Mo', baseQty: 3200, baseRate: 0.024 },
  { name: 'Database', resourceType: 'RDS PostgreSQL', unit: 'Hours', baseQty: 96, baseRate: 0.65 },
  { name: 'Networking', resourceType: 'CloudFront CDN', unit: 'GB', baseQty: 1400, baseRate: 0.085 },
  { name: 'Analytics', resourceType: 'Athena Query', unit: 'TB Scanned', baseQty: 12, baseRate: 5.0 },
  { name: 'Serverless', resourceType: 'Lambda Function', unit: 'Requests-M', baseQty: 45, baseRate: 0.20 },
  { name: 'Container', resourceType: 'EKS Cluster', unit: 'Hours', baseQty: 72, baseRate: 0.45 },
];

const accounts = [
  { id: '112233445566', name: 'Production', weight: 0.55 },
  { id: '223344556677', name: 'Development', weight: 0.20 },
  { id: '334455667788', name: 'Testing', weight: 0.15 },
  { id: '445566778899', name: 'Analytics', weight: 0.10 },
];

const regions = ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-south-1', 'ap-southeast-1'];

const tagTemplates = [
  { team: 'engineering', bu: 'technology', env: 'prod', project: 'clyro', owner: 'alex', cc: 'CC-101-TECH' },
  { team: 'data-platform', bu: 'technology', env: 'prod', project: 'analytics', owner: 'priya', cc: 'CC-102-DATA' },
  { team: 'product', bu: 'product', env: 'prod', project: 'customer-portal', owner: 'david', cc: 'CC-103-PROD' },
  { team: 'engineering', bu: 'technology', env: 'dev', project: 'clyro', owner: 'sarah', cc: 'CC-101-TECH' },
  { team: 'qa', bu: 'technology', env: 'test', project: 'testing-suite', owner: 'vikram', cc: 'CC-104-QA' },
  { team: 'devops', bu: 'operations', env: 'staging', project: 'internal-tools', owner: 'alex', cc: 'CC-105-OPS' },
  { team: 'marketing', bu: 'marketing', env: 'prod', project: 'growth-web', owner: 'elena', cc: 'CC-106-MKTG' },
];

const headers = [
  'date',
  'year',
  'month',
  'day',
  'cloud_provider',
  'account_id',
  'project_id',
  'environment',
  'business_unit',
  'department',
  'cost_center',
  'region',
  'service',
  'resource_type',
  'usage_quantity',
  'usage_unit',
  'list_cost',
  'discount_amount',
  'net_cost',
  'forecast_monthly_cost',
  'budget_amount',
  'budget_utilization_pct',
  'cost_variance_7d_pct',
  'cost_variance_30d_pct',
  'anomaly_score',
  'is_anomaly',
  'currency',
  'tags'
];

const rows = [];

// Generate records from Jan 1, 2026 to Sep 5, 2026 (248 days)
const startDate = new Date(2026, 0, 1);
const endDate = new Date(2026, 8, 5); // Sep 5, 2026

for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const dayOfWeek = d.getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const weekendFactor = isWeekend ? 0.82 : 1.04;

  // Check if this date falls into anomaly period: August 20 to August 28, 2026
  const isLateAugustSpike = (month === 8 && day >= 18 && day <= 28);

  for (const acct of accounts) {
    // Pick 2-4 services per account per day to create realistic density
    const numServices = acct.id === '112233445566' ? 5 : 3;
    for (let sIdx = 0; sIdx < numServices; sIdx++) {
      const svc = services[(sIdx + day) % services.length];
      const region = regions[(day + sIdx + parseInt(acct.id.slice(-2))) % regions.length];
      const tagTpl = tagTemplates[(sIdx + day) % tagTemplates.length];
      
      const env = acct.id === '112233445566' ? 'prod' : (acct.id === '223344556677' ? 'dev' : (acct.id === '334455667788' ? 'test' : 'analytics'));
      const effectiveTag = { ...tagTpl, env, service: svc.name.toLowerCase() };
      
      // Calculate realistic usage and costs
      let qtyMult = acct.weight * weekendFactor * (0.92 + Math.sin(day * 0.4) * 0.08);
      
      let isAnomaly = 0;
      let anomalyScore = 0.2 + (Math.sin(day * 0.7) + 1) * 0.3;
      let var7d = Math.round((Math.sin(day) * 5) * 10) / 10;
      let var30d = Math.round((Math.cos(day) * 8) * 10) / 10;

      // Anomaly spike on Compute and Database during late August
      if (isLateAugustSpike && acct.id === '112233445566' && (svc.name === 'Compute' || svc.name === 'Database')) {
        if (svc.name === 'Compute') {
          qtyMult *= 2.45;
          isAnomaly = 1;
          anomalyScore = 3.42;
          var7d = 72.4;
          var30d = 55.2;
        } else if (svc.name === 'Database') {
          qtyMult *= 1.85;
          isAnomaly = 1;
          anomalyScore = 2.65;
          var7d = 38.6;
          var30d = 29.8;
        }
      }

      const usageQty = Math.round(svc.baseQty * qtyMult * 10) / 10;
      const listCost = Math.round(usageQty * svc.baseRate * 100) / 100;
      // AWS enterprise discount 5-12%
      const discountPct = acct.id === '112233445566' ? 0.10 : 0.05;
      const discountAmt = Math.round(listCost * discountPct * 100) / 100;
      const netCost = Math.round((listCost - discountAmt) * 100) / 100;

      // Monthly budget and forecast values
      const budgetAmount = Math.round(listCost * 30 * 1.15);
      const budgetUtilPct = Math.round((netCost * 30 / budgetAmount) * 1000) / 10;
      const forecastCost = Math.round(netCost * 30 * (1 + (var7d > 0 ? 0.12 : -0.02)));

      const tagString = `team=${effectiveTag.team};env=${effectiveTag.env};bu=${effectiveTag.bu};project=${effectiveTag.project};service=${effectiveTag.service};owner=${effectiveTag.owner};cost_center=${effectiveTag.cc}`;

      rows.push([
        dateStr,
        year,
        month,
        day,
        'AWS',
        acct.id,
        effectiveTag.project,
        effectiveTag.env,
        effectiveTag.bu,
        effectiveTag.team,
        effectiveTag.cc,
        region,
        svc.name,
        svc.resourceType,
        usageQty,
        svc.unit,
        listCost,
        discountAmt,
        netCost,
        forecastCost,
        budgetAmount,
        budgetUtilPct,
        var7d,
        var30d,
        anomalyScore,
        isAnomaly,
        'USD',
        `"${tagString}"`
      ].join(','));
    }
  }
}

const csvContent = [headers.join(','), ...rows].join('\n');

// Write to data directory and public/data directory
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, 'cloud_budget_dataset.csv'), csvContent);

const publicDataDir = path.join(process.cwd(), 'public', 'data');
if (!fs.existsSync(publicDataDir)) fs.mkdirSync(publicDataDir, { recursive: true });
fs.writeFileSync(path.join(publicDataDir, 'cloud_budget_dataset.csv'), csvContent);

console.log(`Successfully generated ${rows.length} records in cloud_budget_dataset.csv`);
