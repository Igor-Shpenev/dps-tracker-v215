module.exports = {
  apps: [
    {
      name: 'dps-tracker',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -H 0.0.0.0 -p 10000',
      cwd: process.cwd(),  // Используем текущую директорию
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 10000,
        HOST: '0.0.0.0'
      },
      error_file: './logs/app-error.log',
      out_file: './logs/app-out.log',
      log_file: './logs/app-combined.log',
      time: true,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      listen_timeout: 10000,
      kill_timeout: 5000
    }
  ]
};
