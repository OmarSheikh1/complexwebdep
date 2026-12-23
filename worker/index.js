const keys = require('./keys');
const redis = require('redis');

const redisClient = redis.createClient({
  socket: {
    host: keys.redisHost,
    port: keys.redisPort,
    reconnectStrategy: () => 1000,
  },
});

const sub = redisClient.duplicate();

// Iterative Fibonacci avoids blocking the event loop on large numbers
function fib(index) {
  if (index < 2) return 1;
  let a = 1, b = 1;
  for (let i = 2; i <= index; i++) {
    [a, b] = [b, a + b];
  }
  return b;
}

(async () => {
  // Error listeners prevent unhandled error crashes when Redis disconnects
  redisClient.on('error', (err) => console.error('Redis Client Error:', err));
  sub.on('error', (err) => console.error('Redis Sub Error:', err));

  // Explicit .connect() calls are mandatory in modern node-redis
  await redisClient.connect();
  await sub.connect();

  // In v4+, the message handler is passed directly into .subscribe()
  await sub.subscribe('insert', async (message) => {
    const index = parseInt(message, 10);
    if (isNaN(index)) return;

    await redisClient.hSet('values', message, fib(index));
  });
})();
