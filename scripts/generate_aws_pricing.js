import fs from 'fs';
import path from 'path';

const pricingHeaders = [
  'service',
  'region',
  'product',
  'unit',
  'price',
  'effective_date',
  'currency'
];

const pricingRows = [
  // Compute
  ['Compute', 'us-east-1', 'm5.large Linux On-Demand', 'Hourly', '0.096', '2026-08-01', 'USD'],
  ['Compute', 'us-east-1', 'c5.xlarge Linux On-Demand', 'Hourly', '0.170', '2026-08-01', 'USD'],
  ['Compute', 'us-east-1', 't4g.medium ARM Linux', 'Hourly', '0.0336', '2026-08-01', 'USD'],
  ['Compute', 'us-west-2', 'm5.large Linux On-Demand', 'Hourly', '0.096', '2026-08-01', 'USD'],
  ['Compute', 'eu-west-1', 'm5.large Linux On-Demand', 'Hourly', '0.107', '2026-08-01', 'USD'],
  ['Compute', 'ap-south-1', 'm5.large Linux On-Demand', 'Hourly', '0.101', '2026-08-01', 'USD'],
  ['Compute', 'ap-southeast-1', 'm5.large Linux On-Demand', 'Hourly', '0.108', '2026-08-01', 'USD'],

  // Storage
  ['Storage', 'us-east-1', 'S3 Standard Storage (first 50 TB)', 'per GB/month', '0.023', '2026-08-01', 'USD'],
  ['Storage', 'us-east-1', 'S3 Standard-Infrequent Access', 'per GB/month', '0.0125', '2026-08-01', 'USD'],
  ['Storage', 'us-east-1', 'S3 Glacier Flexible Retrieval', 'per GB/month', '0.0036', '2026-08-01', 'USD'],
  ['Storage', 'ap-south-1', 'S3 Standard Storage (first 50 TB)', 'per GB/month', '0.025', '2026-08-01', 'USD'],
  ['Storage', 'eu-west-1', 'S3 Standard Storage (first 50 TB)', 'per GB/month', '0.024', '2026-08-01', 'USD'],

  // Database
  ['Database', 'us-east-1', 'RDS db.r5.large PostgreSQL Multi-AZ', 'Hourly', '0.480', '2026-08-01', 'USD'],
  ['Database', 'us-east-1', 'RDS db.t4g.medium PostgreSQL', 'Hourly', '0.068', '2026-08-01', 'USD'],
  ['Database', 'ap-south-1', 'RDS db.r5.large PostgreSQL Multi-AZ', 'Hourly', '0.510', '2026-08-01', 'USD'],
  ['Database', 'us-east-1', 'DynamoDB On-Demand Read Request Units', 'per Million Units', '0.25', '2026-08-01', 'USD'],
  ['Database', 'us-east-1', 'DynamoDB On-Demand Write Request Units', 'per Million Units', '1.25', '2026-08-01', 'USD'],

  // Networking
  ['Networking', 'us-east-1', 'CloudFront Data Transfer Out (first 10 TB)', 'per GB', '0.085', '2026-08-01', 'USD'],
  ['Networking', 'ap-south-1', 'CloudFront Data Transfer Out', 'per GB', '0.109', '2026-08-01', 'USD'],
  ['Networking', 'us-east-1', 'NAT Gateway Hourly Charge', 'Hourly', '0.045', '2026-08-01', 'USD'],

  // Container
  ['Container', 'us-east-1', 'EKS Cluster Management Fee', 'Hourly', '0.100', '2026-08-01', 'USD'],
  ['Container', 'ap-south-1', 'EKS Cluster Management Fee', 'Hourly', '0.100', '2026-08-01', 'USD'],

  // Serverless
  ['Serverless', 'us-east-1', 'AWS Lambda Invocations', 'per Million Requests', '0.20', '2026-08-01', 'USD'],
  ['Serverless', 'us-east-1', 'AWS Lambda Duration (x86)', 'per GB-second', '0.0000166667', '2026-08-01', 'USD'],

  // Analytics
  ['Analytics', 'us-east-1', 'Amazon Athena Query Scanning', 'per TB Scanned', '5.00', '2026-08-01', 'USD'],
  ['Analytics', 'ap-south-1', 'Amazon Athena Query Scanning', 'per TB Scanned', '5.00', '2026-08-01', 'USD'],
];

const csvContent = [pricingHeaders.join(','), ...pricingRows.map(r => r.join(','))].join('\n');

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, 'aws_pricing_dataset.csv'), csvContent);

const publicDataDir = path.join(process.cwd(), 'public', 'data');
if (!fs.existsSync(publicDataDir)) fs.mkdirSync(publicDataDir, { recursive: true });
fs.writeFileSync(path.join(publicDataDir, 'aws_pricing_dataset.csv'), csvContent);

console.log(`Successfully generated ${pricingRows.length} pricing records in aws_pricing_dataset.csv`);
