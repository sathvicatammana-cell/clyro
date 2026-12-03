import { CostRecord, PricingRecord } from '../types';
import { adaptKaggleCsvToCostRecords, adaptAwsPricingCsv, ACCOUNT_MAPPING } from './datasetAdapter';

let cachedCostRecords: CostRecord[] = [];
let cachedPricingRecords: PricingRecord[] = [];
let isLoading = false;
let isLoaded = false;
let loadPromise: Promise<{ costRecords: CostRecord[]; pricingRecords: PricingRecord[] }> | null = null;

export interface DatasetMetadata {
  dataSource: string;
  isDemoData: boolean;
  totalRecords: number;
  startDate: string;
  endDate: string;
  availableServices: string[];
  availableRegions: string[];
  availableAccounts: Array<{ id: string; name: string; type: string }>;
  tagKeys: string[];
  tagValuesByKey: Record<string, string[]>;
}

export async function loadDatasets(): Promise<{
  costRecords: CostRecord[];
  pricingRecords: PricingRecord[];
}> {
  if (isLoaded) {
    return { costRecords: cachedCostRecords, pricingRecords: cachedPricingRecords };
  }

  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = (async () => {
    isLoading = true;
    try {
      // 1. Fetch Cloud Budget CSV
      let budgetCsv = '';
      try {
        const res = await fetch('/data/cloud_budget_dataset.csv');
        if (res.ok) {
          budgetCsv = await res.text();
        } else {
          const apiRes = await fetch('/api/dataset/cloud-budget');
          if (apiRes.ok) budgetCsv = await apiRes.text();
        }
      } catch {
        const apiRes = await fetch('/api/dataset/cloud-budget');
        if (apiRes.ok) budgetCsv = await apiRes.text();
      }

      if (budgetCsv) {
        const { records } = adaptKaggleCsvToCostRecords(budgetCsv);
        cachedCostRecords = records;
      }

      // 2. Fetch AWS Pricing CSV
      let pricingCsv = '';
      try {
        const pRes = await fetch('/data/aws_pricing_dataset.csv');
        if (pRes.ok) {
          pricingCsv = await pRes.text();
        } else {
          const apiRes = await fetch('/api/dataset/pricing');
          if (apiRes.ok) pricingCsv = await apiRes.text();
        }
      } catch {
        const apiRes = await fetch('/api/dataset/pricing');
        if (apiRes.ok) pricingCsv = await apiRes.text();
      }

      if (pricingCsv) {
        cachedPricingRecords = adaptAwsPricingCsv(pricingCsv);
      }

      isLoaded = true;
      return { costRecords: cachedCostRecords, pricingRecords: cachedPricingRecords };
    } catch (err) {
      console.error('[CLYRO] Error loading cloud budget dataset:', err);
      return { costRecords: cachedCostRecords, pricingRecords: cachedPricingRecords };
    } finally {
      isLoading = false;
    }
  })();

  return loadPromise;
}

export function getCachedCostRecords(): CostRecord[] {
  return cachedCostRecords;
}

export function getCachedPricingRecords(): PricingRecord[] {
  return cachedPricingRecords;
}

/**
 * Extracts dynamic services, regions, accounts, and tags directly from loaded dataset
 */
export function getDatasetMetadata(inputRecords?: CostRecord[]): DatasetMetadata {
  const records = inputRecords && inputRecords.length > 0 ? inputRecords : cachedCostRecords;

  const servicesSet = new Set<string>();
  const regionsSet = new Set<string>();
  const accountsMap = new Map<string, { id: string; name: string; type: string }>();
  const tagKeysSet = new Set<string>();
  const tagValuesMap: Record<string, Set<string>> = {};

  let minDate = '9999-99-99';
  let maxDate = '0000-00-00';

  records.forEach((rec) => {
    servicesSet.add(rec.service);
    regionsSet.add(rec.region);

    if (rec.date < minDate) minDate = rec.date;
    if (rec.date > maxDate) maxDate = rec.date;

    const mapped = ACCOUNT_MAPPING[rec.account] || {
      id: rec.account,
      name: rec.account,
      type: 'custom',
    };
    accountsMap.set(rec.account, mapped);

    Object.entries(rec.tags).forEach(([k, v]) => {
      tagKeysSet.add(k);
      if (!tagValuesMap[k]) tagValuesMap[k] = new Set();
      tagValuesMap[k].add(v);
    });
  });

  const tagValuesByKey: Record<string, string[]> = {};
  Object.entries(tagValuesMap).forEach(([k, set]) => {
    tagValuesByKey[k] = Array.from(set).sort();
  });

  const hasRecords = records.length > 0;
  const defaultServices = ['Analytics', 'Compute', 'Container', 'Database', 'Networking', 'Serverless', 'Storage'];
  const defaultRegions = ['ap-south-1', 'ap-southeast-1', 'eu-west-1', 'us-east-1', 'us-west-2'];
  const defaultTagKeys = ['bu', 'cost_center', 'env', 'owner', 'project', 'service', 'team'];
  const defaultTagValuesByKey: Record<string, string[]> = {
    bu: ['marketing', 'operations', 'product', 'technology'],
    cost_center: ['CC-101-TECH', 'CC-102-DATA', 'CC-103-PROD', 'CC-104-QA', 'CC-105-OPS', 'CC-106-MKTG'],
    env: ['analytics', 'dev', 'prod', 'test'],
    owner: ['alex', 'david', 'elena', 'priya', 'sarah', 'vikram'],
    project: ['analytics', 'clyro', 'customer-portal', 'growth-web', 'internal-tools', 'testing-suite'],
    service: ['analytics', 'compute', 'container', 'database', 'networking', 'serverless', 'storage'],
    team: ['data-platform', 'devops', 'engineering', 'marketing', 'product', 'qa'],
  };

  return {
    dataSource: 'Cloud Budget Dataset',
    isDemoData: true,
    totalRecords: records.length,
    startDate: minDate !== '9999-99-99' ? minDate : '2026-01-01',
    endDate: maxDate !== '0000-00-00' ? maxDate : '2026-09-05',
    availableServices: hasRecords ? Array.from(servicesSet).sort() : defaultServices,
    availableRegions: hasRecords ? Array.from(regionsSet).sort() : defaultRegions,
    availableAccounts: Array.from(accountsMap.values()),
    tagKeys: hasRecords && tagKeysSet.size > 0 ? Array.from(tagKeysSet).sort() : defaultTagKeys,
    tagValuesByKey: hasRecords && Object.keys(tagValuesByKey).length > 0 ? tagValuesByKey : defaultTagValuesByKey,
  };
}
