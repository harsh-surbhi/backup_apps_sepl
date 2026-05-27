const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
  app.use(
    '/api/tasktracker',
    createProxyMiddleware({
      target: 'http://127.0.0.1:5004',
      changeOrigin: true,
      pathRewrite: (path) => {
        if (path === '/api/tasktracker/health') return '/health';
        return path.replace(/^\/api\/tasktracker/, '/api');
      },
      logLevel: 'warn',
    })
  );
};
