module.exports = {
  apps: [
    {
      name: 'easyreminder-backend',
      cwd: './backend',
      script: 'npm',
      args: 'run start',
      env: {
        NODE_ENV: 'development',
        PORT: '5001'
      },
      autorestart: true,
      max_restarts: 10,
      restart_delay: 2000
    },
    {
      name: 'easyreminder-frontend',
      cwd: './frontend',
      script: 'npm',
      args: 'start',
      env: {
        NODE_ENV: 'development',
        PORT: '3000',
        HOST: '0.0.0.0'
      },
      autorestart: true,
      max_restarts: 10,
      restart_delay: 2000
    },
    {
      name: 'insurance-backend',
      cwd: './insuranceportal/backend',
      script: 'npm',
      args: 'run dev',
      env: {
        NODE_ENV: 'production',
        PORT: '5002'
      },
      autorestart: true,
      max_restarts: 10,
      restart_delay: 2000
    },
    {
      name: 'insurance-frontend',
      cwd: './insuranceportal/frontend',
      script: 'npm',
      args: 'run dev -- --host 0.0.0.0 --port 3001',
      env: {
        NODE_ENV: 'development',
        PORT: '3001',
        HOST: '0.0.0.0'
      },
      autorestart: true,
      max_restarts: 10,
      restart_delay: 2000
    },
    {
      name: 'billingportal-backend',
      cwd: './billingportal/backend',
      script: 'npm',
      args: 'run dev',
      env: {
        NODE_ENV: 'development',
        PORT: '3004'
      },
      autorestart: true,
      max_restarts: 10,
      restart_delay: 2000
    },
    {
      name: 'billingportal-frontend',
      cwd: './billingportal/frontend',
      script: 'npm',
      args: 'run serve',
      env: {
        NODE_ENV: 'production',
        PORT: '3005'
      },
      autorestart: true,
      max_restarts: 10,
      restart_delay: 2000
    }
  ]
};
