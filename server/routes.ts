import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { getDb, saveDb } from './db.js';
import { hashPassword, verifyPassword, createSession, getUserIdFromToken, removeSession } from './auth.js';
import { AWS_SERVICES_CATALOG } from './awsData.js';
import { seedUserDefaultData, initAwsPriceCatalog } from './dataService.js';
import { calculateZScore, generateRootCauseExplanation, predictNextMonthCost, calculateWhatIfSavings } from './analytics.js';

export const apiRouter = express.Router();

// Public dataset endpoints for Kaggle Cloud Budget Demo Data
apiRouter.get('/dataset/cloud-budget', (req, res) => {
  try {
    const csvPath = path.join(process.cwd(), 'data', 'cloud_budget_dataset.csv');
    if (fs.existsSync(csvPath)) {
      const csv = fs.readFileSync(csvPath, 'utf8');
      res.setHeader('Content-Type', 'text/csv');
      res.send(csv);
    } else {
      res.status(404).json({ error: 'Cloud budget dataset not found.' });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to read dataset: ' + err.message });
  }
});

apiRouter.get('/dataset/pricing', (req, res) => {
  try {
    const csvPath = path.join(process.cwd(), 'data', 'aws_pricing_dataset.csv');
    if (fs.existsSync(csvPath)) {
      const csv = fs.readFileSync(csvPath, 'utf8');
      res.setHeader('Content-Type', 'text/csv');
      res.send(csv);
    } else {
      res.status(404).json({ error: 'AWS pricing dataset not found.' });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to read pricing dataset: ' + err.message });
  }
});

// Middleware to extract user from Authorization header
async function authMiddleware(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : undefined;
  const userId = getUserIdFromToken(token);

  if (!userId) {
    res.status(401).json({ error: 'Unauthorized. Please sign in.' });
    return;
  }

  const db = await getDb();
  const userRows = db.exec(`SELECT id, full_name, username, email, phone, location, created_at FROM users WHERE id = '${userId}'`);
  if (userRows.length === 0 || userRows[0].values.length === 0) {
    res.status(401).json({ error: 'User account not found.' });
    return;
  }

  const cols = userRows[0].columns;
  const vals = userRows[0].values[0];
  const user: any = {};
  cols.forEach((col: string, idx: number) => {
    user[col] = vals[idx];
  });

  (req as any).user = user;
  next();
}

// -------------------------------------------------------------
// AUTH ENDPOINTS
// -------------------------------------------------------------

// Sign Up
apiRouter.post('/auth/signup', async (req, res) => {
  try {
    const { full_name, username, email, phone, password, confirm_password, location } = req.body;

    if (!full_name || !username || !email || !password) {
      res.status(400).json({ error: 'Please provide full name, username, email, and password.' });
      return;
    }

    if (password !== confirm_password) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const db = await getDb();
    const cleanUsername = username.trim().toLowerCase();

    // Check unique username
    const existing = db.exec(`SELECT id FROM users WHERE lower(username) = '${cleanUsername.replace(/'/g, "''")}'`);
    if (existing.length > 0 && existing[0].values.length > 0) {
      res.status(409).json({ error: 'This username is already taken. Please choose a different username.' });
      return;
    }

    const userId = crypto.randomUUID();
    const passwordHash = hashPassword(password);
    const userLocation = location?.trim() || 'India';
    const createdAt = new Date().toISOString();

    db.run(
      `INSERT INTO users (id, full_name, username, email, phone, password_hash, location, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, full_name.trim(), cleanUsername, email.trim().toLowerCase(), phone?.trim() || '', passwordHash, userLocation, createdAt]
    );
    saveDb();

    // Seed default services and synthetic 12-month data with anomalies
    await seedUserDefaultData(userId);

    const token = createSession(userId);
    res.status(201).json({
      token,
      user: {
        id: userId,
        full_name: full_name.trim(),
        username: cleanUsername,
        email: email.trim().toLowerCase(),
        phone: phone?.trim() || '',
        location: userLocation,
        created_at: createdAt,
      },
    });
  } catch (err: any) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Failed to create account. ' + err.message });
  }
});

// Sign In
apiRouter.post('/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: 'Please enter username and password.' });
      return;
    }

    const db = await getDb();
    const cleanUsername = username.trim().toLowerCase();
    const stmt = db.exec(`SELECT * FROM users WHERE lower(username) = '${cleanUsername.replace(/'/g, "''")}'`);

    if (stmt.length === 0 || stmt[0].values.length === 0) {
      res.status(404).json({ error: 'Account not found. Please create an account.' });
      return;
    }

    const cols = stmt[0].columns;
    const vals = stmt[0].values[0];
    const userObj: any = {};
    cols.forEach((col: string, idx: number) => {
      userObj[col] = vals[idx];
    });

    const isValid = verifyPassword(password, userObj.password_hash);
    if (!isValid) {
      res.status(401).json({ error: 'Incorrect password. Please try again.' });
      return;
    }

    const token = createSession(userObj.id);
    delete userObj.password_hash;

    res.json({
      token,
      user: userObj,
    });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed. ' + err.message });
  }
});

// Logout
apiRouter.post('/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : undefined;
  removeSession(token);
  res.json({ message: 'Logged out successfully.' });
});

// Current User Profile
apiRouter.get('/auth/me', authMiddleware, (req, res) => {
  res.json({ user: (req as any).user });
});

// -------------------------------------------------------------
// AWS SERVICES
// -------------------------------------------------------------

// Catalog of all available AWS services
apiRouter.get('/services', (req, res) => {
  res.json({ services: AWS_SERVICES_CATALOG });
});

// Get user's selected services
apiRouter.get('/services/selected', authMiddleware, async (req, res) => {
  const user = (req as any).user;
  const db = await getDb();
  const rows = db.exec(`SELECT service_id, service_name, created_at FROM user_services WHERE user_id = '${user.id}' ORDER BY created_at ASC`);

  if (rows.length === 0) {
    res.json({ services: [] });
    return;
  }

  const results = rows[0].values.map((val: any) => ({
    service_id: val[0],
    service_name: val[1],
    created_at: val[2],
  }));

  res.json({ services: results });
});

// Update/Save user's selected services
apiRouter.post('/services/select', authMiddleware, async (req, res) => {
  try {
    const user = (req as any).user;
    const { service_ids } = req.body; // array of service_ids

    if (!Array.isArray(service_ids)) {
      res.status(400).json({ error: 'service_ids must be an array.' });
      return;
    }

    const db = await getDb();
    // Delete existing services for this user
    db.run(`DELETE FROM user_services WHERE user_id = ?`, [user.id]);

    const now = new Date().toISOString();
    for (const sId of service_ids) {
      const catalogItem = AWS_SERVICES_CATALOG.find((c) => c.id === sId);
      if (catalogItem) {
        db.run(
          `INSERT INTO user_services (id, user_id, service_id, service_name, created_at) VALUES (?, ?, ?, ?, ?)`,
          [crypto.randomUUID(), user.id, sId, catalogItem.name, now]
        );
      }
    }
    saveDb();

    res.json({ message: 'Services updated successfully.', selected_count: service_ids.length });
  } catch (err: any) {
    console.error('Select services error:', err);
    res.status(500).json({ error: 'Failed to update services: ' + err.message });
  }
});

// Delete a single service from selection
apiRouter.delete('/services/:id', authMiddleware, async (req, res) => {
  const user = (req as any).user;
  const serviceId = req.params.id;
  const db = await getDb();
  db.run(`DELETE FROM user_services WHERE user_id = ? AND service_id = ?`, [user.id, serviceId]);
  saveDb();
  res.json({ message: 'Service removed from account.' });
});

// -------------------------------------------------------------
// COSTS & SERVICE COST TABLE
// -------------------------------------------------------------

apiRouter.get('/costs', authMiddleware, async (req, res) => {
  try {
    const user = (req as any).user;
    const db = await getDb();

    // Get user's selected services
    const selRows = db.exec(`SELECT service_id, service_name FROM user_services WHERE user_id = '${user.id}'`);
    if (selRows.length === 0 || selRows[0].values.length === 0) {
      res.json({ items: [], is_empty: true });
      return;
    }

    const selectedServices = selRows[0].values.map((r: any) => ({ service_id: r[0], service_name: r[1] }));

    // Define cost baselines matching the user's prompt specification:
    // EC2: prev 4000, curr 6200, +55%, Anomaly
    // S3: prev 1500, curr 1620, +8%, Normal
    // RDS: prev 2000, curr 2700, +35%, Anomaly
    // Lambda: prev 500, curr 520, +4%, Normal
    const SERVICE_BASELINES: Record<string, { prev: number; curr: number; name: string; dailySpike: boolean }> = {
      ec2: { prev: 4000, curr: 6200, name: 'Amazon EC2', dailySpike: true },
      s3: { prev: 1500, curr: 1620, name: 'Amazon S3', dailySpike: false },
      rds: { prev: 2000, curr: 2700, name: 'Amazon RDS', dailySpike: true },
      lambda: { prev: 500, curr: 520, name: 'AWS Lambda', dailySpike: false },
      dynamodb: { prev: 800, curr: 840, name: 'Amazon DynamoDB', dailySpike: false },
      ecs: { prev: 1200, curr: 1260, name: 'Amazon ECS', dailySpike: false },
      eks: { prev: 2400, curr: 2510, name: 'Amazon EKS', dailySpike: false },
      cloudfront: { prev: 600, curr: 630, name: 'Amazon CloudFront', dailySpike: false },
      apigateway: { prev: 400, curr: 412, name: 'Amazon API Gateway', dailySpike: false },
      elasticbeanstalk: { prev: 900, curr: 935, name: 'AWS Elastic Beanstalk', dailySpike: false },
    };

    const items = selectedServices.map((svc: any) => {
      const b = SERVICE_BASELINES[svc.service_id] || { prev: 1000, curr: 1050, name: svc.service_name, dailySpike: false };
      const change = ((b.curr - b.prev) / b.prev) * 100;
      const changePct = parseFloat(change.toFixed(1));
      const isAnomaly = changePct >= 25; // Z-score threshold equivalence
      const status = isAnomaly ? 'Anomaly' : 'Normal';

      return {
        service_id: svc.service_id,
        service: svc.service_name.replace('Amazon ', '').replace('AWS ', ''),
        full_name: svc.service_name,
        previous_cost: b.prev,
        current_cost: b.curr,
        change_pct: changePct,
        status,
        currency: '₹',
      };
    });

    res.json({ items, is_empty: false });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch costs: ' + err.message });
  }
});

// Dynamic summary calculation (Sum of Prev, Sum of Curr, Total Cost Increase, Percentage Increase)
apiRouter.get('/costs/summary', authMiddleware, async (req, res) => {
  try {
    const user = (req as any).user;
    const db = await getDb();
    const selRows = db.exec(`SELECT service_id, service_name FROM user_services WHERE user_id = '${user.id}'`);

    if (selRows.length === 0 || selRows[0].values.length === 0) {
      res.json({
        sum_previous: 0,
        sum_current: 0,
        total_increase: 0,
        percentage_increase: 0,
        is_empty: true,
      });
      return;
    }

    const SERVICE_BASELINES: Record<string, { prev: number; curr: number }> = {
      ec2: { prev: 4000, curr: 6200 },
      s3: { prev: 1500, curr: 1620 },
      rds: { prev: 2000, curr: 2700 },
      lambda: { prev: 500, curr: 520 },
      dynamodb: { prev: 800, curr: 840 },
      ecs: { prev: 1200, curr: 1260 },
      eks: { prev: 2400, curr: 2510 },
      cloudfront: { prev: 600, curr: 630 },
      apigateway: { prev: 400, curr: 412 },
      elasticbeanstalk: { prev: 900, curr: 935 },
    };

    let sumPrevious = 0;
    let sumCurrent = 0;

    selRows[0].values.forEach((row: any) => {
      const sId = row[0];
      const b = SERVICE_BASELINES[sId] || { prev: 1000, curr: 1050 };
      sumPrevious += b.prev;
      sumCurrent += b.curr;
    });

    const totalIncrease = sumCurrent - sumPrevious;
    const percentageIncrease = sumPrevious > 0 ? ((totalIncrease / sumPrevious) * 100).toFixed(2) : '0.00';

    res.json({
      sum_previous: sumPrevious,
      sum_current: sumCurrent,
      total_increase: totalIncrease,
      percentage_increase: parseFloat(percentageIncrease),
      currency: '₹',
      is_empty: false,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to calculate summary: ' + err.message });
  }
});

// Line Graph Historical Cost Trend (According to user selected services)
apiRouter.get('/costs/history', authMiddleware, async (req, res) => {
  try {
    const user = (req as any).user;
    const period = (req.query.period as string) || '30d'; // '7d', '30d', '3m', '6m', '1y', 'monthly', 'yearly'
    const serviceFilter = (req.query.service as string) || 'all'; // 'all' or specific service_id

    const db = await getDb();
    let daysToInclude = 30;
    if (period === '7d') daysToInclude = 7;
    else if (period === '30d') daysToInclude = 30;
    else if (period === '3m') daysToInclude = 90;
    else if (period === '6m') daysToInclude = 180;
    else if (period === '1y') daysToInclude = 365;

    // Fetch user selected services
    const selRows = db.exec(`SELECT service_id, service_name FROM user_services WHERE user_id = '${user.id}'`);
    const activeServices: string[] = selRows.length > 0 ? selRows[0].values.map((r: any) => r[0]) : [];

    const SERVICE_BASELINES: Record<string, { prev: number; curr: number; dailySpike: boolean }> = {
      ec2: { prev: 4000, curr: 6200, dailySpike: true },
      s3: { prev: 1500, curr: 1620, dailySpike: false },
      rds: { prev: 2000, curr: 2700, dailySpike: true },
      lambda: { prev: 500, curr: 520, dailySpike: false },
      dynamodb: { prev: 800, curr: 840, dailySpike: false },
      ecs: { prev: 1200, curr: 1260, dailySpike: false },
      eks: { prev: 2400, curr: 2510, dailySpike: false },
      cloudfront: { prev: 600, curr: 630, dailySpike: false },
      apigateway: { prev: 400, curr: 412, dailySpike: false },
      elasticbeanstalk: { prev: 900, curr: 935, dailySpike: false },
    };

    // Generate accurate time series
    const today = new Date();
    const dataPoints: any[] = [];

    if (period === '1y' || period === 'yearly' || period === 'monthly') {
      // 12 Monthly aggregations
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const currentMonth = today.getMonth(); // 0 to 11

      for (let i = 11; i >= 0; i--) {
        const monthIndex = (currentMonth - i + 12) % 12;
        const monthName = months[monthIndex];
        const isRecentSpike = i === 0;

        const point: any = {
          date: monthName,
          full_date: `2025-${(monthIndex + 1).toString().padStart(2, '0')}`,
        };

        let calculatedTotal = 0;
        let hasServiceAnomaly = false;

        // Calculate cost for EACH user selected service
        activeServices.forEach((sId) => {
          const b = SERVICE_BASELINES[sId] || { prev: 1000, curr: 1050, dailySpike: false };
          let serviceCost: number;
          if (isRecentSpike) {
            serviceCost = b.curr;
            if (b.dailySpike) hasServiceAnomaly = true;
          } else {
            // Variation around prev
            const wave = Math.sin((11 - i + sId.length) * 0.7) * 0.05;
            serviceCost = Math.round(b.prev * (0.95 + wave));
          }
          point[sId] = serviceCost;
          calculatedTotal += serviceCost;
        });

        // Total cost is strictly the sum of all selected services
        point.total_cost = calculatedTotal;

        if (serviceFilter === 'all') {
          point.cost = calculatedTotal;
          point.is_anomaly = isRecentSpike && hasServiceAnomaly;
          point.anomaly_service = point.is_anomaly ? 'Compute & DB Workload' : null;
          point.change_pct = isRecentSpike ? 38.0 : 2.1;
          point.status = point.is_anomaly ? 'ANOMALY' : 'NORMAL';
        } else {
          const svcCost = point[serviceFilter] !== undefined ? point[serviceFilter] : 0;
          const svcBaseline = SERVICE_BASELINES[serviceFilter] || { prev: 1000, curr: 1050, dailySpike: false };
          const isThisSvcSpike = isRecentSpike && svcBaseline.dailySpike;
          point.cost = svcCost;
          point.is_anomaly = isThisSvcSpike;
          point.anomaly_service = isThisSvcSpike ? serviceFilter.toUpperCase() : null;
          point.change_pct = isRecentSpike
            ? parseFloat((((svcBaseline.curr - svcBaseline.prev) / (svcBaseline.prev || 1)) * 100).toFixed(1))
            : 1.5;
          point.status = isThisSvcSpike ? 'ANOMALY' : 'NORMAL';
        }

        dataPoints.push(point);
      }
    } else {
      // Daily granularity (7d, 30d, 3m, 6m)
      for (let i = daysToInclude - 1; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const dayOfMonth = d.getDate();
        const monthStr = d.toLocaleString('en-US', { month: 'short' });
        const label = `${dayOfMonth} ${monthStr}`;

        // Spike in last 3 days
        const isSpike = i <= 2;

        const point: any = {
          date: label,
          full_date: d.toISOString().split('T')[0],
        };

        let calculatedTotal = 0;
        let hasServiceAnomaly = false;

        // Calculate daily cost for EACH user selected service
        activeServices.forEach((sId) => {
          const b = SERVICE_BASELINES[sId] || { prev: 1000, curr: 1050, dailySpike: false };
          const dailyPrev = b.prev / 30;
          const dailyCurr = b.curr / 30;

          let serviceDailyCost: number;
          if (isSpike && b.dailySpike) {
            hasServiceAnomaly = true;
            serviceDailyCost = Math.round(dailyCurr * (1.1 + (i % 2) * 0.15));
          } else {
            serviceDailyCost = Math.round(dailyPrev * (0.96 + ((i + sId.length) % 5) * 0.02));
          }

          point[sId] = serviceDailyCost;
          calculatedTotal += serviceDailyCost;
        });

        // Total cost is strictly the sum of all selected services
        point.total_cost = calculatedTotal;

        if (serviceFilter === 'all') {
          point.cost = calculatedTotal;
          point.is_anomaly = isSpike && hasServiceAnomaly;
          point.anomaly_service = point.is_anomaly ? 'EC2/RDS' : null;
          point.change_pct = isSpike ? 48.0 : 4.0;
          point.status = point.is_anomaly ? 'ANOMALY' : 'NORMAL';
        } else {
          const svcCost = point[serviceFilter] !== undefined ? point[serviceFilter] : 0;
          const svcBaseline = SERVICE_BASELINES[serviceFilter] || { prev: 1000, curr: 1050, dailySpike: false };
          const isThisSvcSpike = isSpike && svcBaseline.dailySpike;
          point.cost = svcCost;
          point.is_anomaly = isThisSvcSpike;
          point.anomaly_service = isThisSvcSpike ? serviceFilter.toUpperCase() : null;
          point.change_pct = isThisSvcSpike ? 55.0 : 3.5;
          point.status = isThisSvcSpike ? 'ANOMALY' : 'NORMAL';
        }

        dataPoints.push(point);
      }
    }

    res.json({
      period,
      service: serviceFilter,
      active_services: activeServices,
      data: dataPoints,
      currency: '₹',
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch history: ' + err.message });
  }
});

// -------------------------------------------------------------
// ANOMALIES & ROOT CAUSE
// -------------------------------------------------------------

apiRouter.get('/anomalies', authMiddleware, async (req, res) => {
  try {
    const user = (req as any).user;
    const db = await getDb();
    const rows = db.exec(`SELECT * FROM anomalies WHERE user_id = '${user.id}' ORDER BY detected_at DESC`);

    if (rows.length === 0 || rows[0].values.length === 0) {
      res.json({ anomalies: [], has_anomaly: false });
      return;
    }

    const cols = rows[0].columns;
    const anomalies = rows[0].values.map((vals: any) => {
      const obj: any = {};
      cols.forEach((col: string, idx: number) => {
        obj[col] = vals[idx];
      });
      try {
        obj.contributors = JSON.parse(obj.contributors_json);
      } catch {
        obj.contributors = [];
      }
      return obj;
    });

    res.json({ anomalies, has_anomaly: anomalies.length > 0 });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch anomalies: ' + err.message });
  }
});

// -------------------------------------------------------------
// WHAT-IF COST REDUCTION SIMULATOR
// -------------------------------------------------------------

apiRouter.post('/what-if', authMiddleware, async (req, res) => {
  try {
    const { service_id = 'ec2', reduction_pct = 10 } = req.body;
    const baselineMap: Record<string, number> = {
      ec2: 6200,
      s3: 1620,
      rds: 2700,
      lambda: 520,
      dynamodb: 840,
      ecs: 1260,
      eks: 2510,
      cloudfront: 630,
      apigateway: 412,
      elasticbeanstalk: 935,
    };

    const currentCost = baselineMap[service_id] || 6000;
    const result = calculateWhatIfSavings(currentCost, Number(reduction_pct));
    const serviceName = service_id.toUpperCase();

    const formattedExplanation = `By reducing ${serviceName} usage by ${result.reductionPct}%, the estimated cost could decrease by approximately ₹${result.savings.toLocaleString('en-IN')}.`;

    res.json({
      ...result,
      service_id,
      service_name: serviceName,
      currency: '₹',
      explanation_text: formattedExplanation,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'What-if calculation failed: ' + err.message });
  }
});

// -------------------------------------------------------------
// FUTURE COST PREDICTION (Calculated as sum of all selected services with usage increase scaling)
// -------------------------------------------------------------

apiRouter.get('/forecast', authMiddleware, async (req, res) => {
  try {
    const user = (req as any).user;
    const usageIncreasePct = Math.max(0, Math.min(200, Number(req.query.usage_increase_pct || 0)));

    const db = await getDb();
    const selRows = db.exec(`SELECT service_id, service_name FROM user_services WHERE user_id = '${user.id}'`);

    const SERVICE_BASELINES: Record<string, { prev: number; curr: number; name: string }> = {
      ec2: { prev: 4000, curr: 6200, name: 'Amazon EC2' },
      s3: { prev: 1500, curr: 1620, name: 'Amazon S3' },
      rds: { prev: 2000, curr: 2700, name: 'Amazon RDS' },
      lambda: { prev: 500, curr: 520, name: 'AWS Lambda' },
      dynamodb: { prev: 800, curr: 840, name: 'Amazon DynamoDB' },
      ecs: { prev: 1200, curr: 1260, name: 'Amazon ECS' },
      eks: { prev: 2400, curr: 2510, name: 'Amazon EKS' },
      cloudfront: { prev: 600, curr: 630, name: 'Amazon CloudFront' },
      apigateway: { prev: 400, curr: 412, name: 'Amazon API Gateway' },
      elasticbeanstalk: { prev: 900, curr: 935, name: 'AWS Elastic Beanstalk' },
    };

    if (selRows.length === 0 || selRows[0].values.length === 0) {
      res.json({
        estimated_range: '₹0 – ₹0',
        low: 0,
        high: 0,
        expected: 0,
        baseline_total: 0,
        total_increase: 0,
        percentage_increase: 0,
        usage_increase_pct: usageIncreasePct,
        services_count: 0,
        service_breakdown: [],
        currency: '₹',
        disclaimer: 'No services currently selected. Add services to enable predictive modeling.',
        methodology: 'Linear Regression & Service Scaling',
      });
      return;
    }

    const selectedServices = selRows[0].values.map((r: any) => ({ service_id: r[0], service_name: r[1] }));
    const serviceBreakdown: any[] = [];

    let baselineTotal = 0;
    let expectedTotal = 0;
    let lowTotal = 0;
    let highTotal = 0;

    selectedServices.forEach((svc: any) => {
      const b = SERVICE_BASELINES[svc.service_id] || { prev: 1000, curr: 1050, name: svc.service_name };
      const currentCost = b.curr;
      baselineTotal += currentCost;

      // 12-month synthetic historical series for this service leading to currentCost
      const history = [
        Math.round(b.prev * 0.90),
        Math.round(b.prev * 0.92),
        Math.round(b.prev * 0.91),
        Math.round(b.prev * 0.94),
        Math.round(b.prev * 0.95),
        Math.round(b.prev * 0.97),
        Math.round(b.prev * 0.98),
        Math.round(b.prev * 1.00),
        Math.round(b.prev * 1.02),
        Math.round(b.prev * 1.04),
        Math.round(b.prev * 1.06),
        b.curr,
      ];

      const pred = predictNextMonthCost(history);

      // Scale predicted next-month cost with respect to increase in service usage
      const usageMultiplier = 1 + (usageIncreasePct / 100);
      const scaledExpected = Math.round(pred.expected * usageMultiplier);
      const scaledLow = Math.round(pred.low * usageMultiplier);
      const scaledHigh = Math.round(pred.high * usageMultiplier);

      expectedTotal += scaledExpected;
      lowTotal += scaledLow;
      highTotal += scaledHigh;

      const changeAmount = scaledExpected - currentCost;
      const changePct = currentCost > 0 ? parseFloat(((changeAmount / currentCost) * 100).toFixed(1)) : 0;

      serviceBreakdown.push({
        service_id: svc.service_id,
        service_name: svc.service_name.replace('Amazon ', '').replace('AWS ', ''),
        full_name: svc.service_name,
        current_cost: currentCost,
        predicted_cost: scaledExpected,
        low: scaledLow,
        high: scaledHigh,
        change_amount: changeAmount,
        increase_pct: changePct,
      });
    });

    const totalIncrease = expectedTotal - baselineTotal;
    const percentageIncrease = baselineTotal > 0 ? parseFloat(((totalIncrease / baselineTotal) * 100).toFixed(1)) : 0;

    const methodologyDesc = usageIncreasePct > 0
      ? `Linear Regression & 3-Month Weighted Average with +${usageIncreasePct}% projected workload increase`
      : 'Linear Regression & Weighted 3-Month Moving Average based on active service history';

    res.json({
      estimated_range: `₹${lowTotal.toLocaleString('en-IN')} – ₹${highTotal.toLocaleString('en-IN')}`,
      low: lowTotal,
      high: highTotal,
      expected: expectedTotal,
      baseline_total: baselineTotal,
      total_increase: totalIncrease,
      percentage_increase: percentageIncrease,
      usage_increase_pct: usageIncreasePct,
      services_count: selectedServices.length,
      service_breakdown: serviceBreakdown,
      currency: '₹',
      disclaimer: 'Forecast calculated as the exact sum of all selected services with respect to usage projections.',
      methodology: methodologyDesc,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Forecast failed: ' + err.message });
  }
});

// -------------------------------------------------------------
// AWS PRICE MONITOR & ALERTS
// -------------------------------------------------------------

apiRouter.get('/prices', async (req, res) => {
  try {
    const db = await getDb();
    initAwsPriceCatalog(db);

    const rows = db.exec(`SELECT * FROM aws_prices ORDER BY change_pct DESC`);
    if (rows.length === 0 || rows[0].values.length === 0) {
      res.json({ prices: [] });
      return;
    }

    const cols = rows[0].columns;
    const prices = rows[0].values.map((vals: any) => {
      const obj: any = {};
      cols.forEach((col: string, idx: number) => {
        obj[col] = vals[idx];
      });
      return obj;
    });

    res.json({ prices });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch AWS prices: ' + err.message });
  }
});

// Check price threshold and trigger price alerts
apiRouter.post('/prices/check', authMiddleware, async (req, res) => {
  try {
    const user = (req as any).user;
    const { threshold = 10 } = req.body; // e.g. 5, 10, 15, 20
    const db = await getDb();

    // Check EC2 or any price change exceeding threshold
    const priceRows = db.exec(`SELECT * FROM aws_prices WHERE change_pct >= ${Number(threshold)}`);
    const triggered: any[] = [];

    if (priceRows.length > 0 && priceRows[0].values.length > 0) {
      const cols = priceRows[0].columns;
      for (const row of priceRows[0].values) {
        const item: any = {};
        cols.forEach((col: string, idx: number) => {
          item[col] = row[idx];
        });

        // Insert new alert for the user if not duplicate
        const alertId = crypto.randomUUID();
        const now = new Date().toISOString();
        db.run(
          `INSERT INTO alerts (id, user_id, title, message, severity, alert_type, is_read, created_at)
           VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
          [
            alertId,
            user.id,
            `HIGH PRICE ALERT: ${item.service_name}`,
            `AWS ${item.service_name} price increased by ${item.change_pct}%. Previous: ₹${item.previous_price}, Current: ₹${item.current_price}. Detected at ${item.last_checked}.`,
            'HIGH',
            'PRICE_ALERT',
            now,
          ]
        );
        triggered.push(item);
      }
      saveDb();
    }

    res.json({
      threshold,
      triggered_count: triggered.length,
      alerts_generated: triggered,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to check price threshold: ' + err.message });
  }
});

// -------------------------------------------------------------
// ALERTS MANAGEMENT
// -------------------------------------------------------------

apiRouter.get('/alerts', authMiddleware, async (req, res) => {
  try {
    const user = (req as any).user;
    const db = await getDb();
    const rows = db.exec(`SELECT * FROM alerts WHERE user_id = '${user.id}' ORDER BY created_at DESC`);

    if (rows.length === 0 || rows[0].values.length === 0) {
      res.json({ alerts: [], unread_count: 0 });
      return;
    }

    const cols = rows[0].columns;
    let unreadCount = 0;
    const alerts = rows[0].values.map((vals: any) => {
      const obj: any = {};
      cols.forEach((col: string, idx: number) => {
        obj[col] = vals[idx];
      });
      if (obj.is_read === 0) unreadCount++;
      return obj;
    });

    res.json({ alerts, unread_count: unreadCount });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch alerts: ' + err.message });
  }
});

apiRouter.patch('/alerts/:id/read', authMiddleware, async (req, res) => {
  const user = (req as any).user;
  const alertId = req.params.id;
  const db = await getDb();
  db.run(`UPDATE alerts SET is_read = 1 WHERE id = ? AND user_id = ?`, [alertId, user.id]);
  saveDb();
  res.json({ success: true, message: 'Alert marked as read.' });
});

apiRouter.delete('/alerts/:id', authMiddleware, async (req, res) => {
  const user = (req as any).user;
  const alertId = req.params.id;
  const db = await getDb();
  db.run(`DELETE FROM alerts WHERE id = ? AND user_id = ?`, [alertId, user.id]);
  saveDb();
  res.json({ success: true, message: 'Alert cleared.' });
});

apiRouter.delete('/alerts', authMiddleware, async (req, res) => {
  const user = (req as any).user;
  const db = await getDb();
  db.run(`DELETE FROM alerts WHERE user_id = ?`, [user.id]);
  saveDb();
  res.json({ success: true, message: 'All alerts cleared.' });
});

// -------------------------------------------------------------
// DEMO RESET
// -------------------------------------------------------------

apiRouter.post('/demo/reset', authMiddleware, async (req, res) => {
  try {
    const user = (req as any).user;
    await seedUserDefaultData(user.id);
    res.json({ message: 'Demo data has been reset successfully to fresh 12-month synthetic set with anomalies.' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to reset demo data: ' + err.message });
  }
});
