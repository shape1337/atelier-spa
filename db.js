const mysql = require('mysql2/promise');

const {
  DB_HOST = 'localhost',
  DB_PORT = '3306',
  DB_USER = 'root',
  DB_PASSWORD = '',
  DB_NAME = 'atelier',
  DB_CONNECTION_LIMIT = '10'
} = process.env;

if (!DB_NAME || !/^[A-Za-z0-9_]+$/.test(DB_NAME)) {
  console.error('Invalid DB_NAME. Use only letters, numbers, and underscores.');
  process.exit(1);
}

const serverPool = mysql.createPool({
  host: DB_HOST,
  port: Number(DB_PORT),
  user: DB_USER,
  password: DB_PASSWORD,
  waitForConnections: true,
  connectionLimit: parseInt(DB_CONNECTION_LIMIT, 10) || 10,
  queueLimit: 0
});

const db = mysql.createPool({
  host: DB_HOST,
  port: Number(DB_PORT),
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: parseInt(DB_CONNECTION_LIMIT, 10) || 10,
  queueLimit: 0
});

const initDb = async () => {
  const serverConnection = await serverPool.getConnection();
  try {
    await serverConnection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  } finally {
    serverConnection.release();
  }

  const connection = await db.getConnection();
  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        phone VARCHAR(50) NOT NULL,
        service VARCHAR(255) NOT NULL,
        details TEXT,
        created_at DATETIME NOT NULL,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS contacts (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
  } finally {
    connection.release();
  }

  console.log(`MySQL база данных подключена: ${DB_NAME}@${DB_HOST}:${DB_PORT}`);
};

module.exports = {
  db,
  initDb
};
