module.exports = {
  apps: [
    {
      name: 'nero-bot',
      script: 'index.js',
      cwd: __dirname,
      autorestart: true,
      watch: false,
      max_restarts: 20,
      restart_delay: 5000,
      time: true,
      env_production: {
        NODE_ENV: 'production',
      },
    },
  ],
};
