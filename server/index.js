
const keys = require('./keys');
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const redis = require('redis');

// Express App Setup
const app = express();

app.use(cors());
app.use(express.json());

// Postgres Client Setup
const pgClient = new Pool({
  user: keys.pgUser,
  host: keys.pgHost,
  database: keys.pgDatabase,
  password: keys.pgPassword,
  port: Number(keys.pgPort),
  ssl: process.env.PG_SSL === 'true'
    ? { rejectUnauthorized: true }
    : false,
});

pgClient.on('error', (err) => {
  console.error('Postgres Error:', err);
});

// Redis Client Setup
const redisClient = redis.createClient({
  socket: {
    host: keys.redisHost,
    port: Number(keys.redisPort),
    reconnectStrategy: () => 1000,
  },
});

const redisPublisher = redisClient.duplicate();

redisClient.on('error', (err) => {
  console.error('Redis Client Error:', err);
});

redisPublisher.on('error', (err) => {
  console.error('Redis Publisher Error:', err);
});

// Express Route Handlers

app.get('/', (req, res) => {
  res.send('Hi');
});

app.get('/values/all', async (req, res) => {
  const values = await pgClient.query(
    'SELECT * FROM values'
  );

  res.send(values.rows);
});

app.get('/values/current', async (req, res) => {
  const values = await redisClient.hGetAll('values');

  res.send(values);
});

app.post('/values', async (req, res) => {
  const index = Number(req.body?.index);

  if (!Number.isInteger(index) || index < 0) {
    return res.status(422).send('Invalid index');
  }

  if (index > 40) {
    return res.status(422).send('Index too high');
  }

  await pgClient.query(
    'INSERT INTO values(number) VALUES($1)',
    [index]
  );

  await redisClient.hSet(
    'values',
    String(index),
    'Nothing yet!'
  );

  await redisPublisher.publish(
    'insert',
    String(index)
  );

  res.send({ working: true });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    error: 'Internal Server Error',
  });
});

// Initialize and Start Application
async function start() {
  try {
    // Initialize Postgres
    await pgClient.query(
      'CREATE TABLE IF NOT EXISTS values (number INT)'
    );

    console.log('Connected to Postgres');

    // Initialize Redis Client
    await redisClient.connect();
    console.log('Connected to Redis');

    // Initialize Redis Publisher
    await redisPublisher.connect();
    console.log('Connected to Redis Publisher');

    // Start Express Server
    app.listen(5000, () => {
      console.log('Listening on port 5000');
    });

  } catch (err) {
    console.error('Application startup failed:', err);
    process.exit(1);
  }
}

start();
