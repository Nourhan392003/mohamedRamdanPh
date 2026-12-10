// =========================================================
//  PM2 — إدارة عملية السيرفر في الإنتاج
//  التشغيل:  pm2 start ecosystem.config.js
//  الحفظ:    pm2 save && pm2 startup
// =========================================================
module.exports = {
  apps: [
    {
      name: "mohamed-ramdan-visuals",
      script: "server.js",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "512M",
      watch: false,
      env: {
        NODE_ENV: "production",
        PORT: 5500,
        HOST: "127.0.0.1",
      },
      error_file: "logs/pm2-error.log",
      out_file: "logs/pm2-out.log",
      time: true,
    },
  ],
};
