import crypto from 'crypto';
import { getDb, saveDb } from './db.js';
import { AWS_SERVICES_CATALOG, DEFAULT_AWS_PRICES } from './awsData.js';
import { calculateZScore, generateRootCauseExplanation } from './analytics.js';

export async function seedUserDefaultData(userId: string) {
  const db = await getDb();

  // 1. Ensure default services are selected
  const defaultServiceIds = ['ec2', 's3', 'rds', 'lambda'];
  for (const sId of defaultServiceIds) {
    const catalogItem = AWS_SERVICES_CATALOG.find((c) => c.id === sId);
    if (!catalogItem) continue;

    const existing = db.exec(`SELECT id FROM user_services WHERE user_id = '${userId}' AND service_id = '${sId}'`);
    if (existing.length === 0 || existing[0].values.length === 0) {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      db.run(
        `INSERT INTO user_services (id, user_id, service_id, service_name, created_at) VALUES (?, ?, ?, ?, ?)`,
        [id, userId, sId, catalogItem.name, now]
      );
    }
  }

  // 2. Clear previous cost_records, anomalies, alerts for this user to avoid stale state if resetting
  db.run(`DELETE FROM cost_records WHERE user_id = ?`, [userId]);
  db.run(`DELETE FROM anomalies WHERE user_id = ?`, [userId]);
  db.run(`DELETE FROM alerts WHERE user_id = ?`, [userId]);

  // 3. Generate 12 months of daily and monthly costs
  // Today's date reference
  const today = new Date();

  // Baseline configs tailored to yield prompt's realistic numbers:
  // EC2: prev ~4000, curr ~6200 (+55% anomaly)
  // S3: prev ~1500, curr ~1620 (+8% normal)
  // RDS: prev ~2000, curr ~2700 (+35% anomaly)
  // Lambda: prev ~500, curr ~520 (+4% normal)
  const serviceProfiles: Record<string, { basePrev: number; baseCurr: number; dailyAvg: number; region: string; team: string }> = {
    ec2: { basePrev: 4000, baseCurr: 6200, dailyAvg: 850, region: 'Asia Pacific (Mumbai)', team: 'Core-Infrastructure' },
    s3: { basePrev: 1500, baseCurr: 1620, dailyAvg: 160, region: 'Asia Pacific (Mumbai)', team: 'Data-Storage' },
    rds: { basePrev: 2000, baseCurr: 2700, dailyAvg: 420, region: 'Asia Pacific (Mumbai)', team: 'Platform-DB' },
    lambda: { basePrev: 500, baseCurr: 520, dailyAvg: 60, region: 'Asia Pacific (Mumbai)', team: 'Serverless-API' },
    dynamodb: { basePrev: 800, baseCurr: 840, dailyAvg: 120, region: 'Asia Pacific (Mumbai)', team: 'Analytics' },
    ecs: { basePrev: 1200, baseCurr: 1250, dailyAvg: 180, region: 'Asia Pacific (Mumbai)', team: 'Microservices' },
    eks: { basePrev: 2400, baseCurr: 2500, dailyAvg: 350, region: 'Asia Pacific (Mumbai)', team: 'Platform-K8s' },
    cloudfront: { basePrev: 600, baseCurr: 630, dailyAvg: 90, region: 'Global Edge', team: 'Edge-CDN' },
    apigateway: { basePrev: 400, baseCurr: 410, dailyAvg: 60, region: 'Asia Pacific (Mumbai)', team: 'Gateway-API' },
    elasticbeanstalk: { basePrev: 900, baseCurr: 930, dailyAvg: 130, region: 'Asia Pacific (Mumbai)', team: 'DevOps' },
  };

  // Generate 365 days of data
  for (let i = 365; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];

    for (const sId of defaultServiceIds) {
      const prof = serviceProfiles[sId] || { basePrev: 500, baseCurr: 520, dailyAvg: 100, region: 'Asia Pacific (Mumbai)', team: 'Engineering' };
      
      // Add slight seasonal/weekly wave (lower on weekends)
      const dayOfWeek = d.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const weekendMultiplier = isWeekend ? 0.8 : 1.05;
      
      // Base normal daily variation +/- 10%
      const noise = 0.92 + Math.random() * 0.16;
      let dayCost = Math.round(prof.dailyAvg * weekendMultiplier * noise);

      // In the last 10 days, introduce the spike for EC2 and RDS
      let isAnomalyDay = 0;
      let zVal = 0.2;
      if (i <= 10) {
        if (sId === 'ec2') {
          // EC2 spiked to ~ ₹2,400/day
          dayCost = Math.round(2200 + Math.random() * 350);
          isAnomalyDay = 1;
          zVal = 2.85;
        } else if (sId === 'rds') {
          // RDS elevated
          dayCost = Math.round(750 + Math.random() * 180);
          isAnomalyDay = 1;
          zVal = 2.15;
        }
      }

      const recId = crypto.randomUUID();
      db.run(
        `INSERT INTO cost_records (id, user_id, service_id, date, cost, usage_units, region, team) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [recId, userId, sId, dateStr, dayCost, Math.round(dayCost / 12), prof.region, prof.team]
      );
    }
  }

  // 4. Generate Anomaly entries
  // Anomaly 1: EC2
  const ec2Cause = generateRootCauseExplanation('EC2', 'Asia Pacific (Mumbai)', 'Core-Infrastructure', 55);
  const ec2AnomalyId = crypto.randomUUID();
  db.run(
    `INSERT INTO anomalies (id, user_id, service_id, service_name, detected_at, previous_cost, current_cost, increase, change_pct, z_score, severity, probable_cause, contributors_json, region, team, usage_increase, deployment_event)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ec2AnomalyId,
      userId,
      'ec2',
      'Amazon EC2',
      new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
      4000,
      6200,
      2200,
      55.0,
      2.84,
      'HIGH',
      ec2Cause.explanation,
      JSON.stringify(ec2Cause.contributors),
      'Asia Pacific (Mumbai)',
      'Team-A',
      ec2Cause.usageIncrease,
      ec2Cause.deploymentEvent,
    ]
  );

  // Anomaly 2: RDS
  const rdsCause = generateRootCauseExplanation('RDS', 'Asia Pacific (Mumbai)', 'Platform-DB', 35);
  const rdsAnomalyId = crypto.randomUUID();
  db.run(
    `INSERT INTO anomalies (id, user_id, service_id, service_name, detected_at, previous_cost, current_cost, increase, change_pct, z_score, severity, probable_cause, contributors_json, region, team, usage_increase, deployment_event)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      rdsAnomalyId,
      userId,
      'rds',
      'Amazon RDS',
      new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
      2000,
      2700,
      700,
      35.0,
      2.18,
      'HIGH',
      rdsCause.explanation,
      JSON.stringify(rdsCause.contributors),
      'Asia Pacific (Mumbai)',
      'Team-Database',
      rdsCause.usageIncrease,
      rdsCause.deploymentEvent,
    ]
  );

  // 5. Seed Initial Alerts
  const alert1Id = crypto.randomUUID();
  db.run(
    `INSERT INTO alerts (id, user_id, title, message, severity, alert_type, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    [
      alert1Id,
      userId,
      'EC2 Cost Anomaly Detected',
      'EC2 cost increased by 55% compared to historical baseline. Bombay region compute elevated.',
      'HIGH',
      'COST_ANOMALY',
      new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    ]
  );

  const alert2Id = crypto.randomUUID();
  db.run(
    `INSERT INTO alerts (id, user_id, title, message, severity, alert_type, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    [
      alert2Id,
      userId,
      'RDS Cost Spike Alert',
      'RDS spending increased by 35% following recent schema migration and read-replica scaling.',
      'WARNING',
      'COST_ANOMALY',
      new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
    ]
  );

  const alert3Id = crypto.randomUUID();
  db.run(
    `INSERT INTO alerts (id, user_id, title, message, severity, alert_type, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    [
      alert3Id,
      userId,
      'AWS Price Increase Detected',
      'AWS EC2 published on-demand instance pricing in Mumbai increased by 19.01%.',
      'HIGH',
      'PRICE_ALERT',
      new Date(Date.now() - 22 * 3600 * 1000).toISOString(),
    ]
  );

  // 6. Ensure default AWS prices table is populated
  initAwsPriceCatalog(db);

  saveDb();
}

export function initAwsPriceCatalog(db: any) {
  const existingPrices = db.exec(`SELECT count(*) as cnt FROM aws_prices`);
  if (existingPrices.length === 0 || existingPrices[0].values[0][0] === 0) {
    for (const p of DEFAULT_AWS_PRICES) {
      const pId = crypto.randomUUID();
      db.run(
        `INSERT INTO aws_prices (id, service_id, service_name, region, pricing_model, previous_price, current_price, change_pct, last_checked, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [pId, p.service_id, p.service_name, p.region, p.pricing_model, p.previous_price, p.current_price, p.change_pct, p.last_checked, p.status]
      );
    }
  }
}
