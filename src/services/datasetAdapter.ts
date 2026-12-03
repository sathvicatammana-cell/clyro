import { CostRecord, PricingRecord } from '../types';

/**
 * Parses raw CSV lines handling quoted fields correctly.
 */
export function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Parses tags string format "team=engineering;env=prod;service=compute"
 * into a structured key-value map { team: 'engineering', env: 'prod', service: 'compute' }
 */
export function parseTags(tagsStr?: string): Record<string, string> {
  const tags: Record<string, string> = {};
  if (!tagsStr) return tags;

  // Strip leading/trailing quotes if present
  const cleanStr = tagsStr.replace(/^["']|["']$/g, '').trim();
  if (!cleanStr) return tags;

  // Split by semicolon (or comma if semi not present)
  const delimiter = cleanStr.includes(';') ? ';' : ',';
  const pairs = cleanStr.split(delimiter);

  for (const pair of pairs) {
    const trimmed = pair.trim();
    if (!trimmed) continue;

    const eqIdx = trimmed.indexOf('=');
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim().toLowerCase();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (key && val) {
        tags[key] = val;
      }
    } else {
      // Unpaired tag flag
      tags[trimmed.toLowerCase()] = 'true';
    }
  }

  return tags;
}

/**
 * Normalizes service names to canonical presentation
 */
export function normalizeServiceName(serviceRaw?: string): string {
  if (!serviceRaw) return 'Other';
  const s = serviceRaw.trim();
  const lower = s.toLowerCase();

  if (lower.includes('compute') || lower.includes('ec2')) return 'Compute';
  if (lower.includes('storage') || lower.includes('s3') || lower.includes('ebs')) return 'Storage';
  if (lower.includes('database') || lower.includes('rds') || lower.includes('dynamodb')) return 'Database';
  if (lower.includes('networking') || lower.includes('cloudfront') || lower.includes('vpc')) return 'Networking';
  if (lower.includes('analytics') || lower.includes('athena') || lower.includes('emr')) return 'Analytics';
  if (lower.includes('serverless') || lower.includes('lambda')) return 'Serverless';
  if (lower.includes('container') || lower.includes('eks') || lower.includes('ecs')) return 'Container';

  // Capitalize first letter of each word
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Normalizes region names
 */
export function normalizeRegionName(regionRaw?: string): string {
  if (!regionRaw) return 'global';
  const r = regionRaw.trim().toLowerCase();
  return r;
}

/**
 * Account name and ID mapping helper
 */
export const ACCOUNT_MAPPING: Record<string, { id: string; name: string; type: string }> = {
  '112233445566': { id: '112233445566', name: 'Production', type: 'production' },
  '223344556677': { id: '223344556677', name: 'Development', type: 'development' },
  '334455667788': { id: '334455667788', name: 'Testing', type: 'testing' },
  '445566778899': { id: '445566778899', name: 'Analytics', type: 'analytics' },
  production: { id: '112233445566', name: 'Production', type: 'production' },
  development: { id: '223344556677', name: 'Development', type: 'development' },
  testing: { id: '334455667788', name: 'Testing', type: 'testing' },
  analytics: { id: '445566778899', name: 'Analytics', type: 'analytics' },
};

/**
 * Dataset Adapter: Maps raw Kaggle CSV records into normalized CostRecord objects
 */
export function adaptKaggleCsvToCostRecords(csvText: string): {
  records: CostRecord[];
  errors: string[];
  totalRows: number;
} {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length <= 1) {
    return { records: [], errors: ['CSV is empty or missing headers.'], totalRows: 0 };
  }

  const headerLine = lines[0];
  const headers = parseCsvLine(headerLine).map((h) => h.toLowerCase().trim().replace(/['"]+/g, ''));
  
  // Build column index lookup
  const colMap: Record<string, number> = {};
  headers.forEach((h, idx) => {
    colMap[h] = idx;
  });

  const getCol = (cols: string[], name: string, fallback = ''): string => {
    const idx = colMap[name];
    if (idx !== undefined && idx < cols.length) {
      return cols[idx];
    }
    return fallback;
  };

  const getNumCol = (cols: string[], name: string, fallback = 0): number => {
    const val = getCol(cols, name);
    if (!val) return fallback;
    const n = parseFloat(val.replace(/[^0-9.-]+/g, ''));
    return isNaN(n) ? fallback : n;
  };

  const records: CostRecord[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;

    try {
      const cols = parseCsvLine(line);
      const rawDate = getCol(cols, 'date');
      if (!rawDate) {
        // Skip invalid empty date records
        continue;
      }

      // Safe date parsing
      const d = new Date(rawDate);
      const year = getNumCol(cols, 'year', d.getFullYear() || 2026);
      const month = getNumCol(cols, 'month', (d.getMonth() + 1) || 8);
      const day = getNumCol(cols, 'day', d.getDate() || 1);

      const rawService = getCol(cols, 'service', 'Compute');
      const normalizedService = normalizeServiceName(rawService);
      const rawRegion = getCol(cols, 'region', 'us-east-1');
      const normalizedRegion = normalizeRegionName(rawRegion);
      const rawAccount = getCol(cols, 'account_id', '112233445566');

      const tagsRaw = getCol(cols, 'tags');
      const parsedTags = parseTags(tagsRaw);

      const rawIsAnomaly = getCol(cols, 'is_anomaly', '0');
      const isAnomaly = rawIsAnomaly === '1' || rawIsAnomaly.toLowerCase() === 'true';
      const anomalyScore = getNumCol(cols, 'anomaly_score', 0);

      const netCost = getNumCol(cols, 'net_cost', getNumCol(cols, 'cost', 0));
      const listCost = getNumCol(cols, 'list_cost', netCost);
      const discountAmount = getNumCol(cols, 'discount_amount', Math.max(0, listCost - netCost));

      const record: CostRecord = {
        id: `rec-${i}-${rawAccount}-${normalizedService}`,
        date: rawDate,
        year,
        month,
        day,
        cloudProvider: getCol(cols, 'cloud_provider', 'AWS'),
        account: rawAccount,
        project: getCol(cols, 'project_id', parsedTags['project'] || 'clyro'),
        environment: getCol(cols, 'environment', parsedTags['env'] || 'prod'),
        businessUnit: getCol(cols, 'business_unit', parsedTags['bu'] || 'technology'),
        department: getCol(cols, 'department', parsedTags['team'] || 'engineering'),
        costCenter: getCol(cols, 'cost_center', parsedTags['cost_center'] || 'CC-101-TECH'),
        region: normalizedRegion,
        service: normalizedService,
        resourceType: getCol(cols, 'resource_type', `${normalizedService} Resource`),
        usageQuantity: getNumCol(cols, 'usage_quantity', 1),
        usageUnit: getCol(cols, 'usage_unit', 'Units'),
        listCost,
        discountAmount,
        netCost,
        forecastCost: getNumCol(cols, 'forecast_monthly_cost', netCost * 30),
        budget: getNumCol(cols, 'budget_amount', netCost * 35),
        budgetUtilizationPct: getNumCol(cols, 'budget_utilization_pct', 85),
        variance7d: getNumCol(cols, 'cost_variance_7d_pct', 0),
        variance30d: getNumCol(cols, 'cost_variance_30d_pct', 0),
        anomalyScore,
        isAnomaly,
        currency: getCol(cols, 'currency', 'USD'),
        tags: parsedTags,
        rawTags: tagsRaw,
      };

      records.push(record);
    } catch (err: any) {
      errors.push(`Row ${i} failed to parse: ${err.message}`);
    }
  }

  return {
    records,
    errors,
    totalRows: lines.length - 1,
  };
}

/**
 * Adapter for AWS List Price CSV
 */
export function adaptAwsPricingCsv(csvText: string): PricingRecord[] {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length <= 1) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const colMap: Record<string, number> = {};
  headers.forEach((h, idx) => {
    colMap[h] = idx;
  });

  const getCol = (cols: string[], name: string, fallback = ''): string => {
    const idx = colMap[name];
    return idx !== undefined && idx < cols.length ? cols[idx] : fallback;
  };

  const records: PricingRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const priceStr = getCol(cols, 'price', '0');
    const price = parseFloat(priceStr) || 0;

    records.push({
      service: normalizeServiceName(getCol(cols, 'service', 'Compute')),
      region: normalizeRegionName(getCol(cols, 'region', 'us-east-1')),
      product: getCol(cols, 'product', 'Standard'),
      unit: getCol(cols, 'unit', 'Hourly'),
      price,
      effectiveDate: getCol(cols, 'effective_date', '2026-08-01'),
      currency: getCol(cols, 'currency', 'USD'),
    });
  }

  return records;
}
