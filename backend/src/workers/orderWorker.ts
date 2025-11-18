import { Worker, type Job } from 'bullmq';
import Redis from 'ioredis';
import { MockDexRouter } from '../dex/MockDexRouter.js';
import { updateOrder, createOrderEvent, getOrderById } from '../db/orders.js';
import { config } from '../utils/config.js';
import type { JobData, WebSocketMessage, RoutingPayload, ConfirmedPayload, FailedPayload } from '../types/index.js';

// Initialize Redis connections
const connection = new Redis(config.redis.url, {
  maxRetriesPerRequest: null,
});

const pub = new Redis(config.redis.url);

// Initialize DEX router
const dexRouter = new MockDexRouter();

/**
 * Publish order update to WebSocket clients via Redis pub/sub
 */
const publishUpdate = async (
  orderId: string,
  status: string,
  payload: Record<string, any>
): Promise<void> => {
  const message: WebSocketMessage = {
    orderId,
    status: status as any,
    payload,
    timestamp: Date.now(),
  };

  // Publish to Redis channel for WebSocket streaming
  await pub.publish(`order:${orderId}`, JSON.stringify(message));

  // Persist event to database
  await createOrderEvent(orderId, status, payload);
};

/**
 * Process order execution job
 */
const processOrder = async (job: Job<JobData>): Promise<any> => {
  const { orderId, order } = job.data;
  const logger = {
    info: (msg: string, data?: any) => console.log(`[Order ${orderId}] ${msg}`, data || ''),
    error: (msg: string, data?: any) => console.error(`[Order ${orderId}] ${msg}`, data || ''),
  };

  try {
    // Stage 1: Pending (queued)
    logger.info('Order queued and pending execution');
    await updateOrder(orderId, { status: 'pending', attempts: job.attemptsMade });
    await publishUpdate(orderId, 'pending', { 
      msg: 'Order queued and ready for processing',
      queuePosition: await job.getPosition(),
    });

    // Stage 2: Routing (fetch quotes from DEXes)
    logger.info('Fetching quotes from Raydium and Meteora');
    await updateOrder(orderId, { status: 'routing' });
    await publishUpdate(orderId, 'routing', { msg: 'Fetching quotes from DEXes' });

    const [raydiumQuote, meteoraQuote] = await Promise.all([
      dexRouter.getRaydiumQuote(order.tokenIn, order.tokenOut, order.amountIn),
      dexRouter.getMeteoraQuote(order.tokenIn, order.tokenOut, order.amountIn),
    ]);

    // Choose the best quote (highest estimated output)
    const chosenQuote = raydiumQuote.estimatedOutput >= meteoraQuote.estimatedOutput
      ? raydiumQuote
      : meteoraQuote;

    logger.info('Quotes received', {
      raydium: `${raydiumQuote.estimatedOutput.toFixed(4)} ${order.tokenOut}`,
      meteora: `${meteoraQuote.estimatedOutput.toFixed(4)} ${order.tokenOut}`,
      chosen: chosenQuote.dex,
    });

    // Update order with quotes
    await updateOrder(orderId, {
      raydiumQuote,
      meteoraQuote,
      chosenDex: chosenQuote.dex,
    });

    const routingPayload: RoutingPayload = {
      msg: 'Route selected based on best price',
      raydiumQuote,
      meteoraQuote,
      chosenDex: chosenQuote.dex,
      chosenQuote,
    };
    await publishUpdate(orderId, 'routing', routingPayload);

    // Stage 3: Building (build transaction)
    logger.info('Building transaction');
    await updateOrder(orderId, { status: 'building' });
    await publishUpdate(orderId, 'building', { 
      msg: 'Building transaction for execution',
      dex: chosenQuote.dex,
      estimatedOutput: chosenQuote.estimatedOutput,
    });

    // Simulate transaction building time
    await new Promise(resolve => setTimeout(resolve, 300));

    // Stage 4: Submitted (execute swap)
    logger.info('Submitting transaction to DEX');
    await updateOrder(orderId, { status: 'submitted' });
    await publishUpdate(orderId, 'submitted', { 
      msg: 'Transaction submitted to blockchain',
      dex: chosenQuote.dex,
    });

    // Execute the swap
    const execResult = await dexRouter.executeSwap(
      chosenQuote.dex,
      order.tokenIn,
      order.tokenOut,
      order.amountIn,
      chosenQuote.price
    );

    // Check slippage protection
    const slippageOk = dexRouter.checkSlippage(
      chosenQuote.estimatedOutput,
      execResult.actualOutput,
      order.slippage
    );

    if (!slippageOk) {
      throw new Error(
        `Slippage exceeded: expected ${chosenQuote.estimatedOutput.toFixed(4)}, ` +
        `got ${execResult.actualOutput.toFixed(4)} (tolerance: ${(order.slippage * 100).toFixed(2)}%)`
      );
    }

    // Stage 5: Confirmed (success)
    logger.info('Transaction confirmed', {
      txHash: execResult.txHash,
      executedPrice: execResult.executedPrice,
      actualOutput: execResult.actualOutput,
    });

    await updateOrder(orderId, {
      status: 'confirmed',
      txHash: execResult.txHash,
      executedPrice: execResult.executedPrice,
    });

    const confirmedPayload: ConfirmedPayload = {
      txHash: execResult.txHash,
      executedPrice: execResult.executedPrice,
      actualOutput: execResult.actualOutput,
    };
    await publishUpdate(orderId, 'confirmed', confirmedPayload);

    return {
      success: true,
      txHash: execResult.txHash,
      executedPrice: execResult.executedPrice,
      actualOutput: execResult.actualOutput,
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error('Order execution failed', { error: errorMessage, attempt: job.attemptsMade });

    // Update order with error
    await updateOrder(orderId, {
      status: 'failed',
      error: errorMessage,
      attempts: job.attemptsMade,
    });

    const failedPayload: FailedPayload = {
      error: errorMessage,
      attempts: job.attemptsMade,
    };
    await publishUpdate(orderId, 'failed', failedPayload);

    // Rethrow to let BullMQ handle retry logic
    throw error;
  }
};

/**
 * Create and start the worker
 */
export const createWorker = (): Worker<JobData> => {
  const worker = new Worker<JobData>('orders', processOrder, {
    connection,
    concurrency: config.queue.concurrency,
    limiter: {
      max: 100, // Max 100 jobs per duration
      duration: 60000, // Per minute (achieves ~100 orders/minute target)
    },
  });

  worker.on('completed', (job) => {
    console.log(`✅ Job ${job.id} completed successfully`);
  });

  worker.on('failed', (job, err) => {
    console.error(`❌ Job ${job?.id} failed:`, err.message);
  });

  worker.on('error', (err) => {
    console.error('Worker error:', err);
  });

  console.log(`🚀 Worker started with concurrency: ${config.queue.concurrency}`);

  return worker;
};

// Start worker if this file is run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  createWorker();
  
  // Graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully...');
    await connection.quit();
    await pub.quit();
    process.exit(0);
  });
}
