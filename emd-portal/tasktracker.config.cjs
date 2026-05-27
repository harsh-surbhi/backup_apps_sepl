module.exports = {
  apps: [
    {
      name: 'tasktracker-backend',
      script: './tasktracker/backend/src/server.ts',
      interpreter: 'node',
      args: '--require ts-node/register',
      watch: false,
      env: {
        NODE_ENV: 'production',
        PORT: 5004
      },
      error_file: './logs/tasktracker-backend-error.log',
      out_file: './logs/tasktracker-backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      max_memory_restart: '500M',
      instances: 1
    }
  ]
};
