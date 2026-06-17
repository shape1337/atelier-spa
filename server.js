require('dotenv').config();
const compression = require('compression');
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const { db, initDb } = require('./db');

const app = express();

app.set('trust proxy', 1);

app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false }));
app.use(compression());
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '7d' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Слишком много запросов. Попробуйте позже.' }
});

app.use('/api/', apiLimiter);

const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'changeme';

const adminAuth = (req, res, next) => {
  const token = req.headers['x-admin-token'] || req.query.token || req.body.token;
  if (!token || token !== ADMIN_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};

const sanitize = (value) => {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/</g, '&lt;').replace(/>/g, '&gt;');
};

const validatePhone = (value) => /^[0-9+\-()\s]{6,20}$/.test(value);

app.post('/api/order', async (req, res) => {
  const name = sanitize(req.body.name);
  const email = sanitize(req.body.email);
  const phone = sanitize(req.body.phone);
  const service = sanitize(req.body.service);
  const details = sanitize(req.body.details);

  if (!name || !phone || !service) {
    return res.status(400).json({ error: 'Не заполнены обязательные поля.' });
  }

  if (email && !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Неверный формат e-mail.' });
  }

  if (!validatePhone(phone)) {
    return res.status(400).json({ error: 'Неверный формат телефона.' });
  }

  const createdAt = new Date().toISOString();
  try {
    await db.execute(
      'INSERT INTO orders (name, email, phone, service, details, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email, phone, service, details, createdAt]
    );
    res.json({ message: 'Заказ принят. Мы свяжемся с вами в ближайшее время.' });
  } catch (err) {
    console.error('Ошибка записи заказа:', err.message);
    res.status(500).json({ error: 'Ошибка сервера. Попробуйте позже.' });
  }
});

app.post('/api/contact', async (req, res) => {
  const name = sanitize(req.body.name);
  const email = sanitize(req.body.email);
  const message = sanitize(req.body.message);

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Не заполнены обязательные поля.' });
  }

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Неверный формат e-mail.' });
  }

  const createdAt = new Date().toISOString();
  try {
    await db.execute(
      'INSERT INTO contacts (name, email, message, created_at) VALUES (?, ?, ?, ?)',
      [name, email, message, createdAt]
    );
    res.json({ message: 'Сообщение отправлено. Спасибо за обращение!' });
  } catch (err) {
    console.error('Ошибка записи сообщения:', err.message);
    res.status(500).json({ error: 'Ошибка сервера. Попробуйте позже.' });
  }
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/api/admin/orders', adminAuth, async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT id, name, email, phone, service, details, created_at FROM orders ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) {
    console.error('Ошибка чтения заказов:', err.message);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.delete('/api/admin/orders/:id', adminAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid id' });
  try {
    const [result] = await db.execute('DELETE FROM orders WHERE id = ?', [id]);
    res.json({ deleted: result.affectedRows });
  } catch (err) {
    console.error('Ошибка удаления заказа:', err.message);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/api/admin/contacts', adminAuth, async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT id, name, email, message, created_at FROM contacts ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) {
    console.error('Ошибка чтения контактов:', err.message);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.delete('/api/admin/contacts/:id', adminAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid id' });
  try {
    const [result] = await db.execute('DELETE FROM contacts WHERE id = ?', [id]);
    res.json({ deleted: result.affectedRows });
  } catch (err) {
    console.error('Ошибка удаления контакта:', err.message);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  res.send('User-agent: *\nDisallow: /api/\n');
});

app.use((req, res, next) => {
  if (req.method === 'GET' && req.accepts('html')) {
    res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
  } else {
    res.status(404).json({ error: 'Не найдено' });
  }
});

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера.' });
});

const PORT = process.env.PORT || 3000;

const start = async () => {
  await initDb();
  app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
  });
};

start().catch((err) => {
  console.error('Ошибка инициализации сервера:', err);
  process.exit(1);
});
