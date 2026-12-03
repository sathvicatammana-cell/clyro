export interface AwsServiceCatalogItem {
  id: string;
  name: string;
  code: string;
  category: string;
  description: string;
  defaultRegion: string;
  pricingModel: string;
  baseCostPerDay: number;
}

export const AWS_SERVICES_CATALOG: AwsServiceCatalogItem[] = [
  {
    id: 'ec2',
    name: 'Amazon EC2',
    code: 'EC2',
    category: 'Compute',
    description: 'Virtual servers in the cloud with resizable compute capacity.',
    defaultRegion: 'Asia Pacific (Mumbai)',
    pricingModel: 'On-Demand / Spot',
    baseCostPerDay: 850,
  },
  {
    id: 's3',
    name: 'Amazon S3',
    code: 'S3',
    category: 'Storage',
    description: 'Scalable object storage for data archiving, backups, and analytics.',
    defaultRegion: 'Asia Pacific (Mumbai)',
    pricingModel: 'Standard / IA',
    baseCostPerDay: 160,
  },
  {
    id: 'rds',
    name: 'Amazon RDS',
    code: 'RDS',
    category: 'Database',
    description: 'Managed relational database service for MySQL, PostgreSQL, and MariaDB.',
    defaultRegion: 'Asia Pacific (Mumbai)',
    pricingModel: 'Multi-AZ DB Instance',
    baseCostPerDay: 420,
  },
  {
    id: 'lambda',
    name: 'AWS Lambda',
    code: 'Lambda',
    category: 'Serverless',
    description: 'Run code without provisioning or managing servers on demand.',
    defaultRegion: 'Asia Pacific (Mumbai)',
    pricingModel: 'Per Request & GB-sec',
    baseCostPerDay: 60,
  },
  {
    id: 'dynamodb',
    name: 'Amazon DynamoDB',
    code: 'DynamoDB',
    category: 'Database',
    description: 'Fast and flexible NoSQL database service for single-digit millisecond latency.',
    defaultRegion: 'Asia Pacific (Mumbai)',
    pricingModel: 'On-Demand Capacity',
    baseCostPerDay: 190,
  },
  {
    id: 'ecs',
    name: 'Amazon ECS',
    code: 'ECS',
    category: 'Containers',
    description: 'Highly scalable container management service running Docker containers.',
    defaultRegion: 'Asia Pacific (Mumbai)',
    pricingModel: 'Fargate vCPU/GB',
    baseCostPerDay: 310,
  },
  {
    id: 'eks',
    name: 'Amazon EKS',
    code: 'EKS',
    category: 'Containers',
    description: 'Managed Kubernetes service to run Kubernetes on AWS without management overhead.',
    defaultRegion: 'Asia Pacific (Mumbai)',
    pricingModel: 'Cluster fee + Compute',
    baseCostPerDay: 580,
  },
  {
    id: 'cloudfront',
    name: 'Amazon CloudFront',
    code: 'CloudFront',
    category: 'Networking & Content',
    description: 'Fast, secure, and programmable global content delivery network (CDN).',
    defaultRegion: 'Global Edge',
    pricingModel: 'Data Transfer Out',
    baseCostPerDay: 140,
  },
  {
    id: 'apigateway',
    name: 'Amazon API Gateway',
    code: 'API Gateway',
    category: 'Networking',
    description: 'Create, publish, maintain, monitor, and secure APIs at any scale.',
    defaultRegion: 'Asia Pacific (Mumbai)',
    pricingModel: 'Per Million Calls',
    baseCostPerDay: 95,
  },
  {
    id: 'elasticbeanstalk',
    name: 'AWS Elastic Beanstalk',
    code: 'Elastic Beanstalk',
    category: 'Compute & Deploy',
    description: 'Deploy and scale web applications and services developed with Java, .NET, PHP, Node.js.',
    defaultRegion: 'Asia Pacific (Mumbai)',
    pricingModel: 'Underlying AWS resources',
    baseCostPerDay: 230,
  },
];

export interface InitialPriceCatalogItem {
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

export const DEFAULT_AWS_PRICES: InitialPriceCatalogItem[] = [
  {
    service_id: 'ec2',
    service_name: 'EC2 c5.xlarge',
    region: 'Mumbai (ap-south-1)',
    pricing_model: 'On-Demand',
    previous_price: 14.20,
    current_price: 16.90,
    change_pct: 19.01,
    last_checked: '10:35 AM',
    status: 'PRICE INCREASE',
  },
  {
    service_id: 's3',
    service_name: 'S3 Standard Storage',
    region: 'Mumbai (ap-south-1)',
    pricing_model: 'Per GB/Month',
    previous_price: 1.95,
    current_price: 1.95,
    change_pct: 0.0,
    last_checked: '10:30 AM',
    status: 'STABLE',
  },
  {
    service_id: 'rds',
    service_name: 'RDS PostgreSQL db.m5.large',
    region: 'Mumbai (ap-south-1)',
    pricing_model: 'Multi-AZ',
    previous_price: 28.50,
    current_price: 32.20,
    change_pct: 12.98,
    last_checked: '09:45 AM',
    status: 'PRICE INCREASE',
  },
  {
    service_id: 'lambda',
    service_name: 'Lambda x86 Duration',
    region: 'Mumbai (ap-south-1)',
    pricing_model: 'Per GB-second',
    previous_price: 0.00135,
    current_price: 0.00135,
    change_pct: 0.0,
    last_checked: '10:15 AM',
    status: 'STABLE',
  },
  {
    service_id: 'dynamodb',
    service_name: 'DynamoDB Write Units',
    region: 'Mumbai (ap-south-1)',
    pricing_model: 'WCU/Hour',
    previous_price: 0.00065,
    current_price: 0.00068,
    change_pct: 4.62,
    last_checked: '08:20 AM',
    status: 'NORMAL',
  },
];
