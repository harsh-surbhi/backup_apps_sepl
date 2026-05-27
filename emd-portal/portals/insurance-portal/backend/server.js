const express = require('express');
const cors = require('cors');
require('dotenv').config();

const errorHandler = require('./middleware/error.middleware');

// Run DB migrations on startup
async function runMigrations() {
  try {
    const db = require('./config/database');
    // Add continue_status column if it doesn't exist (idempotent via IGNORE)
    try {
      await db.query(`ALTER TABLE insurance_policies ADD COLUMN continue_status ENUM('Active','Inactive') NOT NULL DEFAULT 'Active'`);
      console.log('✅ DB migrations applied (continue_status column added)');
    } catch (e) {
      if (!e.message.includes('Duplicate column')) console.error('Migration column warning:', e.message);
    }
    // Auto-set Inactive for all expired policies
    await db.query(`
      UPDATE insurance_policies
      SET continue_status = 'Inactive'
      WHERE DATE(expiry_date) < CURDATE()
        AND continue_status = 'Active'
    `);
    console.log('✅ DB migrations applied (continue_status sync complete)');
  } catch (err) {
    console.error('DB migration warning:', err.message);
  }
}

const app = express();

// Middleware
const allowedOrigin = process.env.CORS_ORIGIN || '*';
const corsOptions = {
  origin: allowedOrigin === '*' ? true : allowedOrigin,
  credentials: true,
};
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging in development
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });
}

// Log all PUT requests with body
app.use((req, res, next) => {
  if (req.method === 'PUT') {
    console.log(`[PUT REQUEST] ${req.path}`);
    console.log('[PUT BODY]', JSON.stringify(req.body, null, 2));
  }
  next();
});

// Routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const policyRoutes = require('./routes/policy.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const insurerRoutes = require('./routes/insurer.routes');
const paymentRoutes = require('./routes/payment.routes');
const categoryRoutes = require('./routes/category.routes');
const agencyRoutes = require('./routes/agency.routes');
const motorRoutes = require('./routes/motor.routes');

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/policies', policyRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/insurers', insurerRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/agencies', agencyRoutes);
app.use('/api/motor', motorRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res, next) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Global error handling middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌐 CORS Origin: ${allowedOrigin}`);
  await runMigrations();
});
