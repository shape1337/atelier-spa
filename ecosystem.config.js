module.exports = {
  apps: [
    {
      name: 'atelier-spa',
      script: 'server.js',
      instances: 1,
      autorestart: true,
      watch: false,
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        DB_HOST: 'localhost',
        DB_PORT: 3306,
        DB_USER: 'cn444491_khrapovatelye',
        DB_PASSWORD: 'yP8L#p#q1g0x',
        DB_NAME: 'cn444491_khrapovatelye',
        DB_CONNECTION_LIMIT: 10,
        ADMIN_TOKEN: 'changeme'
      }
    }
  ]
};
