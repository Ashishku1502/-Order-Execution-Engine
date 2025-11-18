import crypto from 'node:crypto';
import { sleep } from '../utils/sleep.js';
import type { Quote, ExecResult, DexName } from '../types/index.js';

/**
 * Mock DEX Router for simulating Raydium and Meteora quotes and execution
 * In production, this would integrate with actual DEX SDKs
 */
export class MockDexRouter {
  private basePrices: Map<string, number>;

  constructor() {
    // Initialize base prices for common token pairs
    this.basePrices = new Map([
      ['SOL-USDC', 100],
      ['SOL-USDT', 99.8],
      ['ETH-USDC', 2500],
      ['BTC-USDC', 45000],
    ]);
  }

  /**
   * Get base price for a token pair
   */
  private getBasePrice(tokenIn: string, tokenOut: string): number {
    const pair = `${tokenIn}-${tokenOut}`;
    return this.basePrices.get(pair) || 100;
  }

  /**
   * Get quote from Raydium DEX
   * Simulates network latency and price variance
   */
  async getRaydiumQuote(
    tokenIn: string,
    tokenOut: string,
    amountIn: number
  ): Promise<Quote> {
    // Simulate network latency (200-400ms)
    await sleep(200 + Math.random() * 200);

    const basePrice = this.getBasePrice(tokenIn, tokenOut);
    // Raydium typically has slightly higher fees but competitive prices
    const priceVariance = 0.98 + Math.random() * 0.04; // ±2%
    const price = basePrice * priceVariance;
    const fee = 0.003; // 0.3% fee
    const estimatedOutput = amountIn * price * (1 - fee);

    return {
      price,
      fee,
      dex: 'raydium',
      estimatedOutput,
    };
  }

  /**
   * Get quote from Meteora DEX
   * Simulates network latency and price variance
   */
  async getMeteoraQuote(
    tokenIn: string,
    tokenOut: string,
    amountIn: number
  ): Promise<Quote> {
    // Simulate network latency (200-400ms)
    await sleep(200 + Math.random() * 200);

    const basePrice = this.getBasePrice(tokenIn, tokenOut);
    // Meteora typically has lower fees and slightly different pricing
    const priceVariance = 0.97 + Math.random() * 0.05; // ±2.5%
    const price = basePrice * priceVariance;
    const fee = 0.002; // 0.2% fee
    const estimatedOutput = amountIn * price * (1 - fee);

    return {
      price,
      fee,
      dex: 'meteora',
      estimatedOutput,
    };
  }

  /**
   * Execute swap on the chosen DEX
   * Simulates transaction execution with realistic delays
   */
  async executeSwap(
    dex: DexName,
    tokenIn: string,
    tokenOut: string,
    amountIn: number,
    expectedPrice: number
  ): Promise<ExecResult> {
    // Simulate realistic transaction execution time (2-3 seconds)
    await sleep(2000 + Math.random() * 1000);

    // Simulate slight price movement during execution
    const basePrice = this.getBasePrice(tokenIn, tokenOut);
    const executionVariance = 0.995 + Math.random() * 0.01; // ±0.5%
    const executedPrice = basePrice * executionVariance;

    // Calculate actual output after fees
    const fee = dex === 'raydium' ? 0.003 : 0.002;
    const actualOutput = amountIn * executedPrice * (1 - fee);

    // Generate mock transaction hash
    const txHash = crypto.randomBytes(32).toString('hex');

    return {
      txHash,
      executedPrice,
      actualOutput,
    };
  }

  /**
   * Check if slippage is acceptable
   */
  checkSlippage(
    expectedOutput: number,
    actualOutput: number,
    slippageTolerance: number
  ): boolean {
    const minAcceptable = expectedOutput * (1 - slippageTolerance);
    return actualOutput >= minAcceptable;
  }

  /**
   * Get the best quote from multiple DEXes
   */
  async getBestQuote(
    tokenIn: string,
    tokenOut: string,
    amountIn: number
  ): Promise<{ best: Quote; all: Quote[] }> {
    // Fetch quotes from both DEXes in parallel
    const [raydiumQuote, meteoraQuote] = await Promise.all([
      this.getRaydiumQuote(tokenIn, tokenOut, amountIn),
      this.getMeteoraQuote(tokenIn, tokenOut, amountIn),
    ]);

    // Choose the quote with the highest estimated output
    const best = raydiumQuote.estimatedOutput >= meteoraQuote.estimatedOutput
      ? raydiumQuote
      : meteoraQuote;

    return {
      best,
      all: [raydiumQuote, meteoraQuote],
    };
  }
}
