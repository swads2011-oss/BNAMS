import express from 'express';
import http from 'http';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import viteConfig from './vite.config';
import { INITIAL_BASE_ACCOUNTS, INITIAL_APPLICATIONS, INITIAL_GENFORMS } from './src/data/initialData';
import { findMatchingGenformRecord } from './src/utils/genformVerification';
import { toEnglishDigits } from './src/utils/genformGenerator';

const PORT = parseInt(process.env.PORT || '3000', 10);
const DATA_DIR = path.resolve('data');
const DATA_FILE = path.join(DATA_DIR, 'cloud_store.json');

interface CloudStore {
  accounts: any[];
  applications: any[];
  genforms: any[];
  auditLogs: any[];
  mlrSheets?: any[];
  dailyStates?: any[];
  version: number;
  lastUpdated: string;
}

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Load or initialize persistent cloud database
function loadStore(): CloudStore {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.accounts) && parsed.accounts.length > 0) {
        // Ensure root admin and all initial command accounts (Regulating Office, Genform Cells) exist
        INITIAL_BASE_ACCOUNTS.forEach((initAcc) => {
          const exists = parsed.accounts.some((a: any) => a.pNo === initAcc.pNo || a.id === initAcc.id);
          if (!exists) {
            parsed.accounts.push(initAcc);
          }
        });
        if (!Array.isArray(parsed.mlrSheets)) {
          parsed.mlrSheets = [];
        }
        if (!Array.isArray(parsed.dailyStates)) {
          parsed.dailyStates = [];
        }
        return parsed;
      }
    }
  } catch (err) {
    console.error('Error reading cloud_store.json, creating fallback:', err);
  }

  const initialStore: CloudStore = {
    accounts: INITIAL_BASE_ACCOUNTS,
    applications: INITIAL_APPLICATIONS,
    genforms: INITIAL_GENFORMS,
    auditLogs: [],
    mlrSheets: [],
    dailyStates: [],
    version: 1,
    lastUpdated: new Date().toISOString(),
  };

  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialStore, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write initial cloud_store.json:', err);
  }

  return initialStore;
}

function saveStore(store: CloudStore): void {
  try {
    store.version = (store.version || 1) + 1;
    store.lastUpdated = new Date().toISOString();
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save cloud_store.json:', err);
  }
}

let store = loadStore();

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);

  // Allow larger payloads for base64 uniform photos & scanned signature images
  app.use(express.json({ limit: '30mb' }));
  app.use(express.urlencoded({ extended: true, limit: '30mb' }));

  // ==========================================
  // CLOUD REST API ENDPOINTS
  // ==========================================

  // Health check & server status
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'Bangladesh Navy Genform Cloud Database Server',
      accountsCount: store.accounts.length,
      applicationsCount: store.applications.length,
      genformsCount: store.genforms.length,
      serverTime: new Date().toISOString(),
    });
  });

  // Get full cloud dataset for cross-device sync
  app.get('/api/cloud-data', (req, res) => {
    res.json({
      accounts: store.accounts,
      applications: store.applications,
      genforms: store.genforms,
      mlrSheets: store.mlrSheets || [],
      dailyStates: store.dailyStates || [],
      auditLogs: store.auditLogs.slice(-100), // Return latest 100 logs
      version: store.version,
      updatedAt: store.lastUpdated,
    });
  });

  // Get accounts
  app.get('/api/accounts', (req, res) => {
    res.json(store.accounts);
  });

  // Upsert account (Add or edit user by Admin)
  app.post('/api/accounts', (req, res) => {
    const incoming = req.body;
    if (!incoming || !incoming.pNo) {
      return res.status(400).json({ error: 'Missing account or pNo' });
    }

    const index = store.accounts.findIndex(
      (a: any) => a.pNo.toLowerCase() === incoming.pNo.toLowerCase()
    );

    if (index >= 0) {
      store.accounts[index] = { ...store.accounts[index], ...incoming };
    } else {
      store.accounts.unshift(incoming);
    }

    saveStore(store);
    console.log(`[Cloud] Saved user account: ${incoming.pNo} (${incoming.nameBn || incoming.nameEn})`);
    res.json({ success: true, account: incoming, totalAccounts: store.accounts.length });
  });

  // Delete account
  app.delete('/api/accounts/:pNo', (req, res) => {
    const pNo = req.params.pNo;
    if (!pNo || pNo.toLowerCase() === 'admin') {
      return res.status(403).json({ error: 'Cannot delete root admin account' });
    }

    const prevCount = store.accounts.length;
    store.accounts = store.accounts.filter(
      (a: any) => a.pNo.toLowerCase() !== pNo.toLowerCase()
    );

    if (store.accounts.length !== prevCount) {
      saveStore(store);
      console.log(`[Cloud] Deleted user account: ${pNo}`);
    }

    res.json({ success: true, totalAccounts: store.accounts.length });
  });

  // Get applications
  app.get('/api/applications', (req, res) => {
    res.json(store.applications);
  });

  // Upsert application
  app.post('/api/applications', (req, res) => {
    const incoming = req.body;
    if (!incoming || !incoming.id) {
      return res.status(400).json({ error: 'Missing application or application ID' });
    }

    const index = store.applications.findIndex((a: any) => a.id === incoming.id);
    if (index >= 0) {
      store.applications[index] = incoming;
    } else {
      store.applications.unshift(incoming);
    }

    saveStore(store);
    console.log(`[Cloud] Saved application: ${incoming.trackingNumber || incoming.id}`);
    res.json({ success: true, application: incoming });
  });

  // Delete application
  app.delete('/api/applications/:id', (req, res) => {
    const id = req.params.id;
    store.applications = store.applications.filter((a: any) => a.id !== id);
    saveStore(store);
    console.log(`[Cloud] Deleted application: ${id}`);
    res.json({ success: true });
  });

  // Get genforms
  app.get('/api/genforms', (req, res) => {
    res.json(store.genforms);
  });

  // Upsert genform
  app.post('/api/genforms', (req, res) => {
    const incoming = req.body;
    if (!incoming || !incoming.id) {
      return res.status(400).json({ error: 'Missing genform document' });
    }

    const index = store.genforms.findIndex((g: any) => g.id === incoming.id);
    if (index >= 0) {
      store.genforms[index] = incoming;
    } else {
      store.genforms.unshift(incoming);
    }

    saveStore(store);
    console.log(`[Cloud] Published/saved Genform BN-238: ${incoming.genformSlNo}`);
    res.json({ success: true, genform: incoming });
  });

  // Delete genform
  app.delete('/api/genforms/:id', (req, res) => {
    const id = req.params.id;
    store.genforms = store.genforms.filter((g: any) => g.id !== id);
    saveStore(store);
    console.log(`[Cloud] Deleted Genform BN-238: ${id}`);
    res.json({ success: true });
  });

  // Verify Genform authenticity by ID, Serial No, and Cycle Year
  app.get('/api/verify-genform', (req, res) => {
    const id = typeof req.query.id === 'string' ? req.query.id.trim() : undefined;
    const serialRaw =
      (typeof req.query.sl === 'string' && req.query.sl) ||
      (typeof req.query.serial === 'string' && req.query.serial) ||
      '';
    const serial = serialRaw.trim() || undefined;
    const yrRaw =
      (typeof req.query.yr === 'string' && req.query.yr) ||
      (typeof req.query.year === 'string' && req.query.year) ||
      '';
    const yrParsed = yrRaw ? parseInt(toEnglishDigits(yrRaw), 10) : undefined;
    const year = yrParsed && !Number.isNaN(yrParsed) ? yrParsed : undefined;

    const matched = findMatchingGenformRecord(store.genforms || [], {
      id,
      serial,
      year,
    });

    res.json({
      verified: Boolean(matched),
      genform: matched,
    });
  });

  // Post audit log
  app.post('/api/audit-logs', (req, res) => {
    const entry = req.body;
    if (entry) {
      store.auditLogs.push({
        ...entry,
        serverTimestamp: new Date().toISOString(),
      });
      // Keep within bounds
      if (store.auditLogs.length > 500) {
        store.auditLogs = store.auditLogs.slice(-400);
      }
      saveStore(store);
    }
    res.json({ success: true });
  });

  // Get audit logs
  app.get('/api/audit-logs', (req, res) => {
    res.json(store.auditLogs);
  });

  // Get monthly MLR, TJRA & LRA sheets
  app.get('/api/mlr-sheets', (req, res) => {
    res.json(store.mlrSheets || []);
  });

  // Upsert monthly MLR, TJRA & LRA sheet
  app.post('/api/mlr-sheets', (req, res) => {
    const incoming = req.body;
    if (!incoming || !incoming.id) {
      return res.status(400).json({ error: 'Missing MLR sheet or sheet ID' });
    }
    if (!Array.isArray(store.mlrSheets)) {
      store.mlrSheets = [];
    }
    const idx = store.mlrSheets.findIndex((s: any) => s.id === incoming.id);
    if (idx >= 0) {
      store.mlrSheets[idx] = incoming;
    } else {
      store.mlrSheets.unshift(incoming);
    }
    saveStore(store);
    console.log(`[Cloud] Saved monthly MLR sheet: ${incoming.id} (${incoming.approvalStatus})`);
    res.json({ success: true, sheet: incoming });
  });

  // Delete monthly MLR sheet (Admin only action)
  app.delete('/api/mlr-sheets/:id', (req, res) => {
    const id = req.params.id;
    if (Array.isArray(store.mlrSheets)) {
      store.mlrSheets = store.mlrSheets.filter((s: any) => s.id !== id);
      saveStore(store);
      console.log(`[Cloud] Deleted monthly MLR sheet: ${id}`);
    }
    res.json({ success: true });
  });

  // Get daily personnel states archive
  app.get('/api/daily-states', (req, res) => {
    res.json(store.dailyStates || []);
  });

  // Upsert daily personnel state snapshot
  app.post('/api/daily-states', (req, res) => {
    const incoming = req.body;
    if (!incoming || !incoming.id) {
      return res.status(400).json({ error: 'Missing daily state record or ID' });
    }
    if (!Array.isArray(store.dailyStates)) {
      store.dailyStates = [];
    }
    const idx = store.dailyStates.findIndex((d: any) => d.id === incoming.id);
    if (idx >= 0) {
      store.dailyStates[idx] = incoming;
    } else {
      store.dailyStates.unshift(incoming);
    }
    saveStore(store);
    console.log(`[Cloud] Saved daily personnel state: ${incoming.id}`);
    res.json({ success: true, dailyState: incoming });
  });

  // Delete daily personnel state record (Admin only action)
  app.delete('/api/daily-states/:id', (req, res) => {
    const id = req.params.id;
    if (Array.isArray(store.dailyStates)) {
      store.dailyStates = store.dailyStates.filter((d: any) => d.id !== id);
      saveStore(store);
      console.log(`[Cloud] Deleted daily personnel state: ${id}`);
    }
    res.json({ success: true });
  });

  // Reset applications, genforms, and audit logs (Keep all user accounts intact)
  app.post('/api/reset-records', (req, res) => {
    store.applications = [];
    store.genforms = [];
    store.auditLogs = [];
    saveStore(store);
    console.log('[Cloud] Reset all applications, genforms & audit logs while keeping accounts intact.');
    res.json({ success: true, accountsCount: store.accounts.length });
  });

  // ==========================================
  // VITE DEV MIDDLEWARE / STATIC ASSETS
  // ==========================================
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const resolvedUserConfig =
      typeof viteConfig === 'function'
        ? await viteConfig({ mode: process.env.NODE_ENV || 'development', command: 'serve' })
        : viteConfig;
    const isHmrDisabled =
      process.env.DISABLE_HMR === 'true' || resolvedUserConfig?.server?.hmr === false;
    const vite = await createViteServer({
      ...resolvedUserConfig,
      configFile: false,
      server: {
        ...resolvedUserConfig?.server,
        middlewareMode: { server: httpServer },
        ws: { server: httpServer },
        hmr: isHmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[Cloud Server] Bangladesh Navy Portal running on http://0.0.0.0:${PORT}`);
    console.log(`[Cloud Server] Persistent cloud storage: ${DATA_FILE}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal error starting cloud server:', err);
  process.exit(1);
});
