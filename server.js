import express from 'express';
import cors from 'cors';

const app = express();   // ✅ app SE CREA AQUÍ

const BUILD_TAG = '2026-01-22-18:30'; // cámbialo en cada deploy
const PORT = process.env.PORT || 8080;

// Root probe
app.get('/', (req, res) => {
  res.status(200).json({
    service: 'meta-ads-manager-backend',
    status: 'up',
    build: BUILD_TAG
  });
});

// Version probe
app.get('/version', (req, res) => {
  res.status(200).json({ build: BUILD_TAG });
});


// Enable CORS for all origins to allow frontend communication
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Parse JSON bodies
app.use(express.json());

// --- Mock Data Store ---
const MOCK_ACCOUNTS = [
  { id: 'act_56540204', name: 'Meta Pro Portfolio (US)', currency: 'USD', timezone_name: 'America/Los_Angeles' },
  { id: 'act_89146112', name: 'Global Commerce (EU)', currency: 'EUR', timezone_name: 'Europe/Paris' },
  { id: 'act_90424906', name: 'Retargeting Ops (APAC)', currency: 'USD', timezone_name: 'Asia/Singapore' }
];

// --- Endpoints ---

// Health Check
app.get('/healthz', (req, res) => {
  res.status(200).send('OK');
});

// GET /api/adaccounts
app.get('/api/adaccounts', (req, res) => {
  console.log('Fetching ad accounts...');
  res.json({ data: MOCK_ACCOUNTS });
});

// GET /api/insights
app.get('/api/insights', (req, res) => {
  const { account_id, level = 'campaign', date_from, date_to } = req.query;
  
  if (!account_id) {
    return res.status(400).json({ error: 'Missing account_id parameter' });
  }

  // Generate deterministic mock data based on the requested date range
  const startDate = date_from ? new Date(String(date_from)) : new Date(new Date().setDate(new Date().getDate() - 30));
  const endDate = date_to ? new Date(String(date_to)) : new Date();
  
  const data = [];
  const loopDate = new Date(startDate);

  while (loopDate <= endDate) {
    const dateStr = loopDate.toISOString().split('T')[0];
    
    // Create 3 items per day to simulate campaign data
    for (let i = 1; i <= 3; i++) {
      // Simple pseudo-random generator seeded by date for consistency
// Deterministic pseudo-random generator (seeded)
let seed = loopDate.getTime() + i;

const random = () => {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
};

      const spend = 100 + Math.floor(random() * 400);
      const impressions = Math.floor(spend * (20 + random() * 30));
      const clicks = Math.floor(impressions * (0.01 + random() * 0.02));
      const actions = Math.floor(clicks * (0.1 + random() * 0.1));
      
      data.push({
        date: dateStr,
        account_id: String(account_id),
        campaign_id: `cmp_${i}`,
        campaign_name: `Campaign ${i} - ${i === 1 ? 'Awareness' : i === 2 ? 'Traffic' : 'Conversion'}`,
        adset_id: level !== 'campaign' ? `adset_${i}` : undefined,
        adset_name: level !== 'campaign' ? `AdSet ${i}` : undefined,
        ad_id: level === 'ad' ? `ad_${i}` : undefined,
        ad_name: level === 'ad' ? `Ad ${i}` : undefined,
        spend,
        impressions,
        clicks,
        actions,
        reach: Math.floor(impressions * 0.85),
        cpc: spend / (clicks || 1),
        cpm: (spend / (impressions || 1)) * 1000,
        ctr: (clicks / (impressions || 1)) * 100
      });
    }
    loopDate.setDate(loopDate.getDate() + 1);
  }

  res.json({ data });
});

// GET /api/sync/status
app.get('/api/sync/status', (req, res) => {
  const { account_id } = req.query;
  res.json({
    account_id: String(account_id),
    last_synced_at: new Date().toISOString(),
    status: 'SUCCESS'
  });
});

// POST /api/sync
app.post('/api/sync', (req, res) => {
  const { account_id, date_start, date_stop } = req.body;
  console.log(`Triggering sync for ${account_id} from ${date_start} to ${date_stop}`);
  
  res.json({
    success: true,
    message: 'Sync job triggered successfully',
    job_id: 'job_' + Date.now()
  });
});

// Catch-all 404 (debug)
app.use((req, res) => {
  res.status(404).json({
    error: "Not Found",
    path: req.path,
    method: req.method
  });
});

// --- Debug endpoints (temporal) ---
app.get('/__whoami', (req, res) => {
  res.json({
    ok: true,
    service: process.env.K_SERVICE,
    revision: process.env.K_REVISION,
    configuration: process.env.K_CONFIGURATION,
    node: process.version,
    time: new Date().toISOString()
  });
});

app.get('/__routes', (req, res) => {
  const routes = [];
  app._router.stack.forEach((m) => {
    if (m.route && m.route.path) {
      const methods = Object.keys(m.route.methods).map((x) => x.toUpperCase());
      routes.push({ path: m.route.path, methods });
    }
  });
  res.json({ routes });
});

// Start Server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server listening on ${PORT}`);
});

// Root - quick probe
app.get('/', (req, res) => {
  res.status(200).send('Meta Ads Manager Backend is running');
});

// Version marker - change this string each deploy to validate
const DEPLOY_MARKER = process.env.DEPLOY_MARKER || 'deploy-marker-not-set';

app.get('/version', (req, res) => {
  res.json({
    ok: true,
    deploy_marker: DEPLOY_MARKER,
    now: new Date().toISOString()
  });
});
