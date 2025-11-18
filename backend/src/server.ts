import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { config } from './utils/config.js';
import { testConnection } from './db/connection.js';
import { createOrder, getOrderById, getOrdersByUserId } from './db/orders.js';
import type { CreateOrderRequest, CreateOrderResponse } from './types/index.js';

// Initialize Fastify with logging
const fastify = Fastify({
  logger: {
    transport: {
      target: 'pino-pretty',
      options: {
        translateTime: 'HH:MM:ss Z',
        ignore: 'pid,hostname',
      },
    },
  },
});

// Register WebSocket plugin
await fastify.register(websocket);

// Initialize Redis connection for queue
const connection = new Redis(config.redis.url, {
  maxRetriesPerRequest: null,
});

// Initialize BullMQ queue
const orderQueue = new Queue('orders', { connection });

// Validation schema for order creation
const createOrderSchema = z.object({
  userId: z.string().uuid(),
  type: z.enum(['market', 'limit', 'sniper']),
  tokenIn: z.string().min(1),
  tokenOut: z.string().min(1),
  amountIn: z.number().positive(),
  slippage: z.number().min(0).max(1).default(0.01),
});

/**
 * Health check endpoint
 */
fastify.get('/health', async (request, reply) => {
  const dbHealthy = await testConnection();
  const redisHealthy = connection.status === 'ready';

  const health = {
    status: dbHealthy && redisHealthy ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    services: {
      database: dbHealthy ? 'up' : 'down',
      redis: redisHealthy ? 'up' : 'down',
    },
  };

  return reply.code(dbHealthy && redisHealthy ? 200 : 503).send(health);
});

/**
 * Create and execute order endpoint
 */
fastify.post<{ Body: CreateOrderRequest }>('/api/orders/execute', async (request, reply) => {
  try {
    // Validate request body
    const orderData = createOrderSchema.parse(request.body);

    // Generate order ID
    const orderId = randomUUID();

    // Create order in database
    await createOrder(orderId, orderData);

    // Add job to queue with retry configuration
    await orderQueue.add(
      'execute',
      { orderId, order: orderData },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: {
          age: 3600, // Keep completed jobs for 1 hour
          count: 1000,
        },
        removeOnFail: {
          age: 86400, // Keep failed jobs for 24 hours
        },
      }
    );

    fastify.log.info({ orderId, orderData }, 'Order created and queued');

    const response: CreateOrderResponse = { orderId };
    return reply.code(201).send(response);

  } catch (error) {
    if (error instanceof z.ZodError) {
      return reply.code(400).send({
        error: 'Validation failed',
        details: error.errors,
      });
    }

    fastify.log.error(error, 'Failed to create order');
    return reply.code(500).send({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Get order by ID endpoint
 */
fastify.get<{ Params: { orderId: string } }>('/api/orders/:orderId', async (request, reply) => {
  try {
    const { orderId } = request.params;
    const order = await getOrderById(orderId);

    if (!order) {
      return reply.code(404).send({ error: 'Order not found' });
    }

    return reply.send(order);
  } catch (error) {
    fastify.log.error(error, 'Failed to fetch order');
    return reply.code(500).send({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Get orders by user ID endpoint
 */
fastify.get<{ Params: { userId: string } }>('/api/users/:userId/orders', async (request, reply) => {
  try {
    const { userId } = request.params;
    const orders = await getOrdersByUserId(userId);
    return reply.send(orders);
  } catch (error) {
    fastify.log.error(error, 'Failed to fetch user orders');
    return reply.code(500).send({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * WebSocket endpoint for streaming order updates
 */
fastify.get('/ws/order/:orderId', { websocket: true }, (socket, request) => {
  const { orderId } = request.params as { orderId: string };
  
  fastify.log.info({ orderId }, 'WebSocket client connected');

  // Create Redis subscriber for this order
  const sub = new Redis(config.redis.url);
  const channel = `order:${orderId}`;

  // Subscribe to order updates
  sub.subscribe(channel, (err) => {
    if (err) {
      fastify.log.error({ err, orderId }, 'Failed to subscribe to order channel');
      socket.close();
      return;
    }
    fastify.log.info({ orderId, channel }, 'Subscribed to order updates');
  });

  // Forward messages from Redis to WebSocket client
  sub.on('message', (chan, message) => {
    if (chan === channel) {
      try {
        socket.send(message);
      } catch (error) {
        fastify.log.error({ error, orderId }, 'Failed to send message to WebSocket client');
      }
    }
  });

  // Handle client disconnect
  socket.on('close', () => {
    fastify.log.info({ orderId }, 'WebSocket client disconnected');
    sub.unsubscribe(channel);
    sub.quit();
  });

  // Handle errors
  socket.on('error', (error) => {
    fastify.log.error({ error, orderId }, 'WebSocket error');
    sub.unsubscribe(channel);
    sub.quit();
  });
});

/**
 * Start the server
 */
const start = async () => {
  try {
    // Test database connection
    const dbHealthy = await testConnection();
    if (!dbHealthy) {
      throw new Error('Database connection failed');
    }
    fastify.log.info('✅ Database connection established');

    // Test Redis connection
    if (connection.status !== 'ready') {
      throw new Error('Redis connection failed');
    }
    fastify.log.info('✅ Redis connection established');

    // Start server
    await fastify.listen({
      port: config.server.port,
      host: config.server.host,
    });

    fastify.log.info(`🚀 Server listening on ${config.server.host}:${config.server.port}`);
    fastify.log.info(`📊 Queue concurrency: ${config.queue.concurrency}`);
    fastify.log.info(`🔌 WebSocket endpoint: ws://${config.server.host}:${config.server.port}/ws/order/:orderId`);

  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
};

// Graceful shutdown
const shutdown = async () => {
  fastify.log.info('Shutting down gracefully...');
  await fastify.close();
  await connection.quit();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Start server
start();
