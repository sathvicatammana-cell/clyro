import React, { useMemo, useState } from 'react';
import { FileText, Download, Check, Printer, AlertCircle, Calendar } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AwsAccountType, CostRecord, TimeGranularity } from '../types';
import { getCachedCostRecords } from '../services/datasetService';
import {
  filterCostRecords,
  aggregateByDimensions,
  aggregateCostByTime,
  computeTagServiceAnalysis,
  extractAnomaliesFromDataset,
  computeCostEfficiencyScore,
} from '../services/analyticsEngine';

interface ReportGeneratorSectionProps {
  account: AwsAccountType;
  accountRatio: number;
  costRecords?: CostRecord[];
}

type ReportRange = 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';
type ExportFormat = 'pdf' | 'csv' | 'excel';

const SERVICE_FULL_NAMES: Record<string, string> = {
  Compute: 'Amazon EC2',
  Database: 'Amazon RDS',
  Storage: 'Amazon S3',
  Serverless: 'AWS Lambda',
  NoSQL: 'Amazon DynamoDB',
  Networking: 'Amazon CloudFront & VPC',
  Analytics: 'Amazon Athena & EMR',
  Container: 'Amazon EKS & ECS',
};

const formatInr = (value: number): string =>
  `INR ${Math.round(value).toLocaleString('en-IN')}`;

const addDaysIso = (isoDate: string, deltaDays: number): string => {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().split('T')[0];
};

const diffDaysInclusive = (startIso: string, endIso: string): number => {
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const startMs = Date.UTC(sy, sm - 1, sd);
  const endMs = Date.UTC(ey, em - 1, ed);
  return Math.max(1, Math.round((endMs - startMs) / 86400000) + 1);
};

const formatShortDate = (isoDate: string): string => {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

const triggerBlobDownload = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

interface ComputedReportData {
  rangeLabel: string;
  currentPeriodLabel: string;
  previousPeriodLabel: string;
  currentStart: string;
  currentEnd: string;
  daysCount: number;
  recordCount: number;
  granularity: TimeGranularity;
  prevTotal: number;
  currTotal: number;
  deltaTotal: number;
  pctChange: number;
  forecastLabel: string;
  forecastExpected: number;
  forecastLow: number;
  forecastHigh: number;
  whatIfSavings: number;
  whatIfProjected: number;
  efficiency: ReturnType<typeof computeCostEfficiencyScore>;
  serviceRows: Array<{
    service: string;
    fullName: string;
    previous: number;
    current: number;
    delta: number;
    changePct: number;
    status: string;
  }>;
  timeSeriesRows: Array<{
    period: string;
    cost: number;
    changePct: string;
    status: string;
  }>;
  regionRows: Array<{ name: string; totalCost: number }>;
  tagRows: Array<{
    tagName: string;
    total: number;
    primaryRegion: string;
    primaryAccount: string;
  }>;
  anomalies: ReturnType<typeof extractAnomaliesFromDataset>;
}

const buildTimeframeReportData = (
  allRecords: CostRecord[],
  account: AwsAccountType,
  accountRatio: number,
  range: ReportRange,
  customStart: string,
  customEnd: string
): ComputedReportData => {
  const accountFiltered =
    allRecords.length > 0 ? filterCostRecords(allRecords, { account }) : [];
  const scopedAll = accountFiltered.length > 0 ? accountFiltered : allRecords;

  // Determine dataset date bounds
  let minDate = '2026-01-01';
  let maxDate = '2026-09-05';
  if (scopedAll.length > 0) {
    minDate = scopedAll.reduce(
      (min, r) => (r.date < min ? r.date : min),
      scopedAll[0].date
    );
    maxDate = scopedAll.reduce(
      (max, r) => (r.date > max ? r.date : max),
      scopedAll[0].date
    );
  }

  let currentStart = maxDate;
  let currentEnd = maxDate;
  let prevStart = minDate;
  let prevEnd = minDate;
  let rangeLabel = 'Monthly Report';
  let granularity: TimeGranularity = 'weekly';
  let forecastLabel = 'Next 30 Days';
  let forecastDays = 30;
  let isYearlyBaselineFallback = false;

  if (range === 'weekly') {
    currentEnd = maxDate;
    currentStart = addDaysIso(maxDate, -6);
    prevEnd = addDaysIso(currentStart, -1);
    prevStart = addDaysIso(prevEnd, -6);
    rangeLabel = 'Weekly Report (Last 7 Days)';
    granularity = 'daily';
    forecastLabel = 'Next 7 Days';
    forecastDays = 7;
  } else if (range === 'monthly') {
    currentEnd = maxDate;
    currentStart = addDaysIso(maxDate, -29);
    prevEnd = addDaysIso(currentStart, -1);
    prevStart = addDaysIso(prevEnd, -29);
    rangeLabel = 'Monthly Report (Last 30 Days)';
    granularity = 'weekly';
    forecastLabel = 'Next 30 Days';
    forecastDays = 30;
  } else if (range === 'quarterly') {
    currentEnd = maxDate;
    currentStart = addDaysIso(maxDate, -89);
    prevEnd = addDaysIso(currentStart, -1);
    prevStart = addDaysIso(prevEnd, -89);
    rangeLabel = 'Quarterly Report (Last 90 Days)';
    granularity = 'monthly';
    forecastLabel = 'Next Quarter (90 Days)';
    forecastDays = 90;
  } else if (range === 'yearly') {
    currentStart = minDate;
    currentEnd = maxDate;
    const totalDays = diffDaysInclusive(currentStart, currentEnd);
    prevEnd = addDaysIso(currentStart, -1);
    prevStart = addDaysIso(prevEnd, -(totalDays - 1));
    rangeLabel = 'Yearly Report (Year-to-Date)';
    granularity = 'monthly';
    forecastLabel = 'Projected Full Year (365 Days)';
    forecastDays = 365;
  } else {
    // Custom range
    const validStart = customStart && customEnd && customStart <= customEnd ? customStart : addDaysIso(maxDate, -44);
    const validEnd = customStart && customEnd && customStart <= customEnd ? customEnd : maxDate;
    currentStart = validStart;
    currentEnd = validEnd;
    const customDays = diffDaysInclusive(currentStart, currentEnd);
    prevEnd = addDaysIso(currentStart, -1);
    prevStart = addDaysIso(prevEnd, -(customDays - 1));
    rangeLabel = `Custom Report (${customDays} Days)`;
    granularity = customDays <= 14 ? 'daily' : customDays <= 90 ? 'weekly' : 'monthly';
    forecastLabel = `Next ${customDays} Days`;
    forecastDays = customDays;
  }

  const daysCount = diffDaysInclusive(currentStart, currentEnd);
  const currentRecords = scopedAll.filter(
    (r) => r.date >= currentStart && r.date <= currentEnd
  );
  let previousRecords = scopedAll.filter(
    (r) => r.date >= prevStart && r.date <= prevEnd
  );

  // If no prior records exist (e.g., yearly YTD starting at dataset minDate, or custom starting near minDate),
  // compute a clean scaled baseline from the earliest 30 days of the dataset so comparison is realistic.
  let baselineMultiplier = 1;
  if (previousRecords.length === 0 && scopedAll.length > 0) {
    const earlyEnd = addDaysIso(minDate, 29);
    previousRecords = scopedAll.filter((r) => r.date >= minDate && r.date <= earlyEnd);
    const earlyDays = Math.max(
      1,
      new Set(previousRecords.map((r) => r.date)).size
    );
    baselineMultiplier = daysCount / earlyDays;
    isYearlyBaselineFallback = true;
  } else if (previousRecords.length > 0) {
    const prevUniqueDays = Math.max(
      1,
      new Set(previousRecords.map((r) => r.date)).size
    );
    if (prevUniqueDays < daysCount) {
      baselineMultiplier = daysCount / prevUniqueDays;
    }
  }

  // Fallback synthetic scaling if dataset is completely empty
  const fallbackFactorByRange: Record<ReportRange, number> = {
    weekly: 7 / 30,
    monthly: 1,
    quarterly: 3,
    yearly: 8.2,
    custom: daysCount / 30,
  };
  const fallbackScale = accountRatio * fallbackFactorByRange[range];

  const currTotal =
    currentRecords.length > 0
      ? Math.round(currentRecords.reduce((s, r) => s + r.netCost, 0))
      : Math.round(11040 * fallbackScale);

  const prevTotal =
    previousRecords.length > 0
      ? Math.round(
          previousRecords.reduce((s, r) => s + r.netCost, 0) * baselineMultiplier
        )
      : Math.round(8000 * fallbackScale);

  const deltaTotal = currTotal - prevTotal;
  const pctChange =
    prevTotal > 0 ? Math.round((deltaTotal / prevTotal) * 1000) / 10 : 0;

  // Service Breakdown scoped strictly to currentRecords vs previousRecords
  const serviceSet = Array.from(
    new Set([
      ...currentRecords.map((r) => r.service),
      ...previousRecords.map((r) => r.service),
    ])
  );

  const serviceRows =
    serviceSet.length > 0
      ? serviceSet
          .map((svc) => {
            const curr = Math.round(
              currentRecords
                .filter((r) => r.service === svc)
                .reduce((s, r) => s + r.netCost, 0)
            );
            const prev = Math.round(
              previousRecords
                .filter((r) => r.service === svc)
                .reduce((s, r) => s + r.netCost, 0) * baselineMultiplier
            );
            const delta = curr - prev;
            const changePct =
              prev > 0 ? Math.round((delta / prev) * 1000) / 10 : curr > 0 ? 100 : 0;
            const hasAnomaly =
              currentRecords.some((r) => r.service === svc && r.isAnomaly) ||
              changePct >= 25;
            return {
              service: svc,
              fullName: SERVICE_FULL_NAMES[svc] || svc,
              previous: prev,
              current: curr,
              delta,
              changePct,
              status: hasAnomaly ? 'Anomaly' : 'Normal',
            };
          })
          .sort((a, b) => b.current - a.current)
      : [
          {
            service: 'Compute',
            fullName: 'Amazon EC2',
            previous: Math.round(4000 * fallbackScale),
            current: Math.round(6200 * fallbackScale),
            delta: Math.round(2200 * fallbackScale),
            changePct: 55.0,
            status: 'Anomaly',
          },
          {
            service: 'Database',
            fullName: 'Amazon RDS',
            previous: Math.round(2000 * fallbackScale),
            current: Math.round(2700 * fallbackScale),
            delta: Math.round(700 * fallbackScale),
            changePct: 35.0,
            status: 'Anomaly',
          },
          {
            service: 'Storage',
            fullName: 'Amazon S3',
            previous: Math.round(1500 * fallbackScale),
            current: Math.round(1620 * fallbackScale),
            delta: Math.round(120 * fallbackScale),
            changePct: 8.0,
            status: 'Normal',
          },
          {
            service: 'Serverless',
            fullName: 'AWS Lambda',
            previous: Math.round(500 * fallbackScale),
            current: Math.round(520 * fallbackScale),
            delta: Math.round(20 * fallbackScale),
            changePct: 4.0,
            status: 'Normal',
          },
        ];

  // Time-series breakdown matching the chosen timeframe granularity
  const aggregatedPoints = aggregateCostByTime(currentRecords, granularity);
  const timeSeriesRows = aggregatedPoints.map((pt) => ({
    period: pt.date,
    cost: pt.total_cost,
    changePct: String(pt.change_pct),
    status: pt.status,
  }));

  // Region, Tag, Anomaly, Efficiency strictly from currentRecords
  const regionRows = aggregateByDimensions(currentRecords, 'region')
    .slice(0, 6)
    .map((r) => ({ name: r.name, totalCost: r.totalCost }));

  const { tagToServices } = computeTagServiceAnalysis(currentRecords, 'team');
  const tagRows = tagToServices.slice(0, 6).map((t) => ({
    tagName: t.tagName,
    total: t.total,
    primaryRegion: t.primaryRegion,
    primaryAccount: t.primaryAccount,
  }));

  const anomalies = extractAnomaliesFromDataset(currentRecords).slice(0, 6);
  const efficiency = computeCostEfficiencyScore(currentRecords);

  // Forecast & What-If tailored to the selected horizon
  const activeDays = Math.max(
    1,
    new Set(currentRecords.map((r) => r.date)).size || daysCount
  );
  const dailyRate = currTotal / activeDays;
  const trendFactor = pctChange > 15 ? 1.05 : pctChange < -5 ? 0.97 : 1.03;
  const forecastExpected = Math.round(dailyRate * forecastDays * trendFactor);
  const forecastLow = Math.round(forecastExpected * 0.94);
  const forecastHigh = Math.round(forecastExpected * 1.08);

  const whatIfProjected = Math.round(currTotal * 0.8);
  const whatIfSavings = currTotal - whatIfProjected;

  const currentPeriodLabel = `${formatShortDate(currentStart)} - ${formatShortDate(currentEnd)}`;
  const previousPeriodLabel = isYearlyBaselineFallback
    ? `Early-Year Run-Rate Baseline (${daysCount}d eq.)`
    : `${formatShortDate(prevStart)} - ${formatShortDate(prevEnd)}`;

  return {
    rangeLabel,
    currentPeriodLabel,
    previousPeriodLabel,
    currentStart,
    currentEnd,
    daysCount,
    recordCount: currentRecords.length,
    granularity,
    prevTotal,
    currTotal,
    deltaTotal,
    pctChange,
    forecastLabel,
    forecastExpected,
    forecastLow,
    forecastHigh,
    whatIfSavings,
    whatIfProjected,
    efficiency,
    serviceRows,
    timeSeriesRows,
    regionRows,
    tagRows,
    anomalies,
  };
};

export const ReportGeneratorSection: React.FC<ReportGeneratorSectionProps> = ({
  account,
  accountRatio,
  costRecords: propCostRecords,
}) => {
  const [range, setRange] = useState<ReportRange>('monthly');
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [customStartDate, setCustomStartDate] = useState<string>('2026-06-01');
  const [customEndDate, setCustomEndDate] = useState<string>('2026-08-31');
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const allRecords =
    propCostRecords && propCostRecords.length > 0
      ? propCostRecords
      : getCachedCostRecords();

  const reportData = useMemo(
    () =>
      buildTimeframeReportData(
        allRecords,
        account,
        accountRatio,
        range,
        customStartDate,
        customEndDate
      ),
    [allRecords, account, accountRatio, range, customStartDate, customEndDate]
  );

  const reportItemsIncluded = [
    `Executive Summary (${reportData.currentPeriodLabel})`,
    `Period Comparison vs ${reportData.previousPeriodLabel}`,
    `Time-Series Breakdown (${reportData.granularity.toUpperCase()} granularity)`,
    'Service Analysis (EC2, RDS, S3, Lambda & more)',
    'Tag Analysis (Team, Region & Account Mapping)',
    'Region Spend Distribution',
    'AWS Account Allocation',
    'Cost Anomaly Detection & Z-Scores',
    'Root-Cause Attribution & Probable Contributors',
    `Future Cost Forecast (${reportData.forecastLabel})`,
    'What-If 20% Reduction Simulation',
    `Cost Efficiency Score (${reportData.efficiency.overallScore}/100)`,
  ];

  const generatePdfReport = (filename: string) => {
    const accountLabel =
      account === 'all'
        ? 'All AWS Accounts'
        : `${account.charAt(0).toUpperCase()}${account.slice(1)} Account`;
    const generatedAt = new Date().toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 40;

    // Header Banner
    doc.setFillColor(19, 25, 33); // #131921
    doc.rect(0, 0, pageWidth, 86, 'F');
    doc.setFillColor(255, 153, 0); // #FF9900
    doc.rect(0, 86, pageWidth, 4, 'F');

    doc.setTextColor(255, 153, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('CLYRO', margin, 34);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.text(`${reportData.rangeLabel}`, margin + 78, 34);

    doc.setTextColor(203, 213, 225);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(
      `Period: ${reportData.currentPeriodLabel} (${reportData.daysCount} days)   |   Account: ${accountLabel}`,
      margin,
      54
    );
    doc.text(
      `Compared Against: ${reportData.previousPeriodLabel}   |   Generated: ${generatedAt}`,
      margin,
      70
    );

    const getLastY = (fallback: number) =>
      ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY ?? fallback) + 20;

    const ensureSpace = (y: number, needed: number): number => {
      if (y > pageHeight - needed) {
        doc.addPage();
        return 50;
      }
      return y;
    };

    let cursorY = 110;

    // Section 1: Executive Cost Summary
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('1. EXECUTIVE COST SUMMARY', margin, cursorY);
    cursorY += 10;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      head: [['Metric', 'Value', 'Period Context']],
      body: [
        [
          'Current Period Spend',
          formatInr(reportData.currTotal),
          `${reportData.currentPeriodLabel} (${reportData.recordCount.toLocaleString()} records)`,
        ],
        [
          'Comparison Baseline',
          formatInr(reportData.prevTotal),
          reportData.previousPeriodLabel,
        ],
        [
          'Net Spend Variance',
          `${reportData.deltaTotal >= 0 ? '+' : ''}${formatInr(reportData.deltaTotal)} (${reportData.pctChange >= 0 ? '+' : ''}${reportData.pctChange}%)`,
          reportData.deltaTotal > 0
            ? 'Spending increased vs comparison window'
            : 'Spending reduced vs comparison window',
        ],
        [
          'Cost Efficiency Score',
          `${reportData.efficiency.overallScore} / 100 (${reportData.efficiency.status})`,
          reportData.efficiency.summary,
        ],
        [
          `Forecast (${reportData.forecastLabel})`,
          formatInr(reportData.forecastExpected),
          `Range: ${formatInr(reportData.forecastLow)} - ${formatInr(reportData.forecastHigh)} (Estimated)`,
        ],
        [
          'What-If Simulation (20% Reduction)',
          `Est. Savings: ${formatInr(reportData.whatIfSavings)}`,
          `Projected ${range} spend: ${formatInr(reportData.whatIfProjected)} (Estimate only)`,
        ],
      ],
      headStyles: { fillColor: [19, 25, 33], textColor: [255, 153, 0], fontSize: 9 },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      styles: { cellPadding: 6 },
    });

    cursorY = getLastY(cursorY);

    // Section 2: Period Time-Series Breakdown (varies by weekly/monthly/quarterly/yearly/custom!)
    if (reportData.timeSeriesRows.length > 0) {
      cursorY = ensureSpace(cursorY, 170);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(
        `2. ${reportData.granularity.toUpperCase()} COST TREND BREAKDOWN`,
        margin,
        cursorY
      );
      cursorY += 10;

      autoTable(doc, {
        startY: cursorY,
        margin: { left: margin, right: margin },
        head: [['Period', 'Total Spend', 'Period-over-Period Change', 'Status']],
        body: reportData.timeSeriesRows.map((pt) => [
          pt.period,
          formatInr(pt.cost),
          pt.changePct,
          pt.status,
        ]),
        headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 9 },
        bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        styles: { cellPadding: 5 },
      });

      cursorY = getLastY(cursorY);
    }

    // Section 3: Service Cost Breakdown
    cursorY = ensureSpace(cursorY, 170);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('3. SERVICE COST BREAKDOWN', margin, cursorY);
    cursorY += 10;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      head: [['AWS Service', 'Baseline', 'Current', 'Net Delta', 'Change %', 'Status']],
      body: reportData.serviceRows.map((item) => [
        item.fullName,
        formatInr(item.previous),
        formatInr(item.current),
        `${item.delta >= 0 ? '+' : ''}${formatInr(item.delta)}`,
        `${item.changePct >= 0 ? '+' : ''}${item.changePct}%`,
        item.status,
      ]),
      headStyles: { fillColor: [19, 25, 33], textColor: [255, 255, 255], fontSize: 9 },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      styles: { cellPadding: 6 },
    });

    cursorY = getLastY(cursorY);

    // Section 4: Region & Team Allocation
    cursorY = ensureSpace(cursorY, 170);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('4. REGION & TEAM ALLOCATION', margin, cursorY);
    cursorY += 10;

    const allocationRows: string[][] = [
      ...reportData.regionRows.map((r) => [
        'Region',
        r.name,
        formatInr(r.totalCost),
        `${reportData.currentPeriodLabel}`,
      ]),
      ...reportData.tagRows.map((t) => [
        'Tag (Team)',
        t.tagName,
        formatInr(t.total),
        `Region: ${t.primaryRegion} | Account: ${t.primaryAccount}`,
      ]),
    ];

    if (allocationRows.length === 0) {
      allocationRows.push([
        'Scope',
        accountLabel,
        formatInr(reportData.currTotal),
        'Consolidated spend for selected window',
      ]);
    }

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      head: [['Dimension', 'Identifier', 'Period Spend', 'Context']],
      body: allocationRows,
      headStyles: { fillColor: [19, 25, 33], textColor: [255, 255, 255], fontSize: 9 },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      styles: { cellPadding: 5.5 },
    });

    cursorY = getLastY(cursorY);

    // Section 5: Anomalies & Root-Cause Attribution
    cursorY = ensureSpace(cursorY, 150);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('5. ANOMALY DETECTION & ROOT-CAUSE ATTRIBUTION', margin, cursorY);
    cursorY += 10;

    const anomalyRows =
      reportData.anomalies.length > 0
        ? reportData.anomalies.map((a) => [
            a.service_name,
            a.severity,
            `Z = ${a.z_score}`,
            `${a.region} / ${a.team}`,
            `+${formatInr(a.increase)} (+${a.change_pct}%)`,
            a.probable_cause,
          ])
        : [
            [
              'None Detected',
              'NORMAL',
              'Z < 2.0',
              accountLabel,
              'INR 0 (0%)',
              `No statistical cost anomalies detected during ${reportData.currentPeriodLabel}.`,
            ],
          ];

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      head: [['Service', 'Severity', 'Z-Score', 'Scope', 'Spike', 'Probable Cause']],
      body: anomalyRows,
      headStyles: { fillColor: [185, 28, 28], textColor: [255, 255, 255], fontSize: 8.5 },
      bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
      alternateRowStyles: { fillColor: [254, 242, 242] },
      columnStyles: { 5: { cellWidth: 175 } },
      styles: { cellPadding: 5 },
    });

    // Footer on every page
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `CLYRO ${reportData.rangeLabel}  |  ${reportData.currentPeriodLabel}  |  Analytical estimates only.`,
        margin,
        pageHeight - 20
      );
      doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 20, {
        align: 'right',
      });
    }

    const pdfBlob = doc.output('blob');
    triggerBlobDownload(pdfBlob, filename);
  };

  const generateSpreadsheetReport = (filename: string, isExcel: boolean) => {
    const escapeCell = (val: string | number) => {
      const str = String(val);
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };

    const rows: Array<Array<string | number>> = [
      ['CLYRO Cloud Cost Report', reportData.rangeLabel],
      ['Generated', new Date().toLocaleDateString()],
      ['Scope Account', account === 'all' ? 'All Accounts' : account],
      ['Current Period', `${reportData.currentPeriodLabel} (${reportData.daysCount} days)`],
      ['Comparison Baseline', reportData.previousPeriodLabel],
      ['Records Analyzed', reportData.recordCount],
      [''],
      ['Dimension', 'Sub-Item', 'Baseline Cost (INR)', 'Current Cost (INR)', 'Net Delta (INR)', 'Change %', 'Status'],
      [
        'Total',
        'Consolidated Spend',
        reportData.prevTotal,
        reportData.currTotal,
        reportData.deltaTotal,
        `${reportData.pctChange >= 0 ? '+' : ''}${reportData.pctChange}%`,
        reportData.pctChange >= 25 ? 'Anomaly Spike' : 'Normal',
      ],
      ...reportData.serviceRows.map((item) => [
        'Service',
        item.fullName,
        item.previous,
        item.current,
        item.delta,
        `${item.changePct >= 0 ? '+' : ''}${item.changePct}%`,
        item.status,
      ]),
      [''],
      [`${reportData.granularity.toUpperCase()} Cost Trend`, 'Period Spend (INR)', 'Change %', 'Status'],
      ...reportData.timeSeriesRows.map((pt) => [
        pt.period,
        pt.cost,
        pt.changePct,
        pt.status,
      ]),
      [''],
      ['Region / Team Breakdown', 'Identifier', 'Period Spend (INR)', 'Context'],
      ...reportData.regionRows.map((r) => ['Region', r.name, r.totalCost, reportData.currentPeriodLabel]),
      ...reportData.tagRows.map((t) => [
        'Tag (Team)',
        t.tagName,
        t.total,
        `${t.primaryRegion} / ${t.primaryAccount}`,
      ]),
      [''],
      ['Forecast Horizon', reportData.forecastLabel, `Expected: ${formatInr(reportData.forecastExpected)}`, `Range: ${formatInr(reportData.forecastLow)} - ${formatInr(reportData.forecastHigh)}`],
      ['What-If (20% Reduction)', `Est. Savings: ${formatInr(reportData.whatIfSavings)}`, `Projected: ${formatInr(reportData.whatIfProjected)}`],
      ['Cost Efficiency Score', `${reportData.efficiency.overallScore} / 100 (${reportData.efficiency.status})`],
    ];

    const csvText = rows.map((row) => row.map(escapeCell).join(',')).join('\n');
    const mimeType = isExcel
      ? 'application/vnd.ms-excel;charset=utf-8;'
      : 'text/csv;charset=utf-8;';
    const blob = new Blob([csvText], { type: mimeType });
    triggerBlobDownload(blob, filename);
  };

  const handleDownload = () => {
    setIsExporting(true);
    setExportSuccess(false);
    setExportError(null);

    if (range === 'custom' && customStartDate > customEndDate) {
      setExportError('Custom start date must be on or before the end date.');
      setIsExporting(false);
      return;
    }

    try {
      const ext = format === 'pdf' ? 'pdf' : format === 'excel' ? 'xls' : 'csv';
      const rangeSlug =
        range === 'custom' ? `custom_${customStartDate}_to_${customEndDate}` : range;
      const filename = `clyro_cost_report_${rangeSlug}_${account}.${ext}`;

      if (format === 'pdf') {
        generatePdfReport(filename);
      } else {
        generateSpreadsheetReport(filename, format === 'excel');
      }

      setExportSuccess(true);
    } catch (err) {
      console.error('Failed to export report:', err);
      setExportError('Could not generate the report file. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-6" id="report-generator-section">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <FileText className="w-5 h-5 text-[#FF9900]" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              GENERATE COST REPORT
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Export comprehensive enterprise cost analytics across services, tags, anomalies, and forecasting
          </p>
        </div>

        <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
          {reportData.daysCount} Days Selected
        </span>
      </div>

      {/* Configuration Grid: Range & Format */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-4 rounded-lg border border-slate-200 text-xs">
        {/* Report Time Range */}
        <div className="space-y-3">
          <label className="font-bold text-slate-700 uppercase tracking-wider block">
            Select Report Timeframe:
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
            {(['weekly', 'monthly', 'quarterly', 'yearly', 'custom'] as ReportRange[]).map((r) => (
              <button
                key={r}
                onClick={() => {
                  setRange(r);
                  setExportSuccess(false);
                  setExportError(null);
                }}
                className={`py-1.5 px-2 text-center rounded font-bold capitalize transition-colors cursor-pointer ${
                  range === r
                    ? 'bg-slate-900 text-[#FF9900] shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {range === 'custom' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <label className="flex flex-col space-y-1">
                <span className="text-[11px] font-semibold text-slate-600 flex items-center space-x-1">
                  <Calendar className="w-3 h-3 text-slate-500" />
                  <span>Start Date</span>
                </span>
                <input
                  type="date"
                  value={customStartDate}
                  min="2026-01-01"
                  max="2026-09-05"
                  onChange={(e) => {
                    setCustomStartDate(e.target.value);
                    setExportSuccess(false);
                    setExportError(null);
                  }}
                  className="bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
              </label>
              <label className="flex flex-col space-y-1">
                <span className="text-[11px] font-semibold text-slate-600 flex items-center space-x-1">
                  <Calendar className="w-3 h-3 text-slate-500" />
                  <span>End Date</span>
                </span>
                <input
                  type="date"
                  value={customEndDate}
                  min="2026-01-01"
                  max="2026-09-05"
                  onChange={(e) => {
                    setCustomEndDate(e.target.value);
                    setExportSuccess(false);
                    setExportError(null);
                  }}
                  className="bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
              </label>
            </div>
          )}
        </div>

        {/* Export Format */}
        <div className="space-y-2">
          <label className="font-bold text-slate-700 uppercase tracking-wider block">
            Select Export Format:
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'pdf', label: 'PDF Document', icon: Printer },
              { id: 'csv', label: 'CSV Spreadsheet', icon: FileText },
              { id: 'excel', label: 'Excel Workbook', icon: Download },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <button
                  key={f.id}
                  onClick={() => {
                    setFormat(f.id as ExportFormat);
                    setExportSuccess(false);
                  }}
                  className={`py-1.5 px-2.5 flex items-center justify-center space-x-1.5 rounded font-bold text-xs transition-colors cursor-pointer ${
                    format === f.id
                      ? 'bg-[#FF9900] text-[#131921] shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{f.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Period Summary Preview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <p className="text-[11px] uppercase font-bold text-slate-500">Active Window</p>
          <p className="font-bold text-slate-900 mt-1">{reportData.currentPeriodLabel}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">{reportData.recordCount.toLocaleString()} cost records</p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <p className="text-[11px] uppercase font-bold text-slate-500">Period Spend</p>
          <p className="text-base font-black text-slate-900 mt-1">
            ₹{reportData.currTotal.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Baseline: ₹{reportData.prevTotal.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <p className="text-[11px] uppercase font-bold text-slate-500">Period Variance</p>
          <p
            className={`text-base font-black mt-1 ${
              reportData.deltaTotal > 0 ? 'text-red-600' : 'text-emerald-600'
            }`}
          >
            {reportData.deltaTotal >= 0 ? '+' : ''}
            {reportData.pctChange}%
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {reportData.deltaTotal >= 0 ? '+' : '-'}₹
            {Math.abs(reportData.deltaTotal).toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <p className="text-[11px] uppercase font-bold text-slate-500">
            Forecast ({reportData.forecastLabel})
          </p>
          <p className="text-base font-black text-slate-900 mt-1">
            ₹{reportData.forecastExpected.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Anomalies in window: {reportData.anomalies.length}
          </p>
        </div>
      </div>

      {/* Included Sections Checklist */}
      <div className="border border-slate-200 rounded-lg p-4 space-y-2.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
          Included in Generated Executive Report:
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs text-slate-600">
          {reportItemsIncluded.map((item, idx) => (
            <div key={idx} className="flex items-center space-x-2">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <span className="text-xs text-slate-500">
          Generating <strong className="text-slate-800">{reportData.rangeLabel}</strong> for{' '}
          <strong className="text-slate-800">{account === 'all' ? 'All Accounts' : account}</strong>
        </span>

        <button
          onClick={handleDownload}
          disabled={isExporting}
          className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-2.5 rounded-md bg-[#FF9900] hover:bg-[#e68a00] text-[#131921] font-bold text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer disabled:opacity-50"
          id="download-report-btn"
        >
          <Download className={`w-4 h-4 ${isExporting ? 'animate-bounce' : ''}`} />
          <span>{isExporting ? 'Compiling Report...' : `Download ${format.toUpperCase()} Report`}</span>
        </button>
      </div>

      {exportSuccess && (
        <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center space-x-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>
            {reportData.rangeLabel} compiled and downloaded successfully in {format.toUpperCase()} format.
          </span>
        </div>
      )}

      {exportError && (
        <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-800 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-red-600" />
          <span>{exportError}</span>
        </div>
      )}
    </section>
  );
};
