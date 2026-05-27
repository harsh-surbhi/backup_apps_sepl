const express = require('express');
const path = require('path');
const app = express();

const distPath = path.join(__dirname, 'dist');

// Serve static files from /insurance/assets/ - must be before SPA handler
app.use('/insurance/assets', express.static(path.join(distPath, 'assets'), {
  maxAge: '1y',
  immutable: true,
  setHeaders: (res, filepath) => {
    if (filepath.endsWith('.js')) {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    } else if (filepath.endsWith('.css')) {
      res.setHeader('Content-Type', 'text/css; charset=utf-8');
    }
  }
}));

// Serve index.html for all OTHER /insurance routes (SPA routing) - after assets
app.get(/^\/insurance(\/.*)?$/, (req, res, next) => {
  // If this is an asset request that wasn't handled above, skip
  if (req.path.includes('/assets/')) {
    return next();
  }
  // Prevent caching of index.html
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.sendFile(path.join(distPath, 'index.html'));
});

// Root redirect
app.get('/', (req, res) => {
  res.redirect('/insurance/');
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 Insurance frontend server running on port ${PORT}`);
  console.log(`📁 Serving from: ${distPath}`);
});
