import { MockDexRouter } from '../dex/MockDexRouter';

describe('MockDexRouter', () => {
  let router: MockDexRouter;

  beforeEach(() => {
    router = new MockDexRouter();
  });

  describe('getRaydiumQuote', () => {
    it('should return a valid quote with expected structure', async () => {
      const quote = await router.getRaydiumQuote('SOL', 'USDC', 1.5);

      expect(quote).toHaveProperty('price');
      expect(quote).toHaveProperty('fee');
      expect(quote).toHaveProperty('dex');
      expect(quote).toHaveProperty('estimatedOutput');
      expect(quote.dex).toBe('raydium');
      expect(quote.fee).toBe(0.003);
      expect(quote.price).toBeGreaterThan(0);
      expect(quote.estimatedOutput).toBeGreaterThan(0);
    });

    it('should return prices within expected range', async () => {
      const quotes = await Promise.all(
        Array.from({ length: 10 }, () => router.getRaydiumQuote('SOL', 'USDC', 1))
      );

      for (const quote of quotes) {
        // Price should be within ±2% of base price (100)
        expect(quote.price).toBeGreaterThanOrEqual(98);
        expect(quote.price).toBeLessThanOrEqual(102);
      }
    });

    it('should calculate estimated output correctly', async () => {
      const amountIn = 2.0;
      const quote = await router.getRaydiumQuote('SOL', 'USDC', amountIn);
      
      const expectedOutput = amountIn * quote.price * (1 - quote.fee);
      expect(quote.estimatedOutput).toBeCloseTo(expectedOutput, 6);
    });
  });

  describe('getMeteoraQuote', () => {
    it('should return a valid quote with expected structure', async () => {
      const quote = await router.getMeteoraQuote('SOL', 'USDC', 1.5);

      expect(quote).toHaveProperty('price');
      expect(quote).toHaveProperty('fee');
      expect(quote).toHaveProperty('dex');
      expect(quote).toHaveProperty('estimatedOutput');
      expect(quote.dex).toBe('meteora');
      expect(quote.fee).toBe(0.002);
      expect(quote.price).toBeGreaterThan(0);
      expect(quote.estimatedOutput).toBeGreaterThan(0);
    });

    it('should have lower fees than Raydium', async () => {
      const meteoraQuote = await router.getMeteoraQuote('SOL', 'USDC', 1);
      const raydiumQuote = await router.getRaydiumQuote('SOL', 'USDC', 1);

      expect(meteoraQuote.fee).toBeLessThan(raydiumQuote.fee);
    });
  });

  describe('getBestQuote', () => {
    it('should return both quotes and select the best one', async () => {
      const result = await router.getBestQuote('SOL', 'USDC', 1.5);

      expect(result).toHaveProperty('best');
      expect(result).toHaveProperty('all');
      expect(result.all).toHaveLength(2);
      
      const [raydium, meteora] = result.all;
      expect(raydium.dex).toBe('raydium');
      expect(meteora.dex).toBe('meteora');

      // Best quote should have the highest estimated output
      const maxOutput = Math.max(raydium.estimatedOutput, meteora.estimatedOutput);
      expect(result.best.estimatedOutput).toBe(maxOutput);
    });

    it('should consistently choose the quote with higher output', async () => {
      const results = await Promise.all(
        Array.from({ length: 5 }, () => router.getBestQuote('SOL', 'USDC', 1))
      );

      for (const result of results) {
        const otherQuote = result.all.find(q => q.dex !== result.best.dex);
        expect(result.best.estimatedOutput).toBeGreaterThanOrEqual(otherQuote!.estimatedOutput);
      }
    });
  });

  describe('executeSwap', () => {
    it('should return a valid execution result', async () => {
      const result = await router.executeSwap('raydium', 'SOL', 'USDC', 1.5, 100);

      expect(result).toHaveProperty('txHash');
      expect(result).toHaveProperty('executedPrice');
      expect(result).toHaveProperty('actualOutput');
      expect(result.txHash).toHaveLength(64); // 32 bytes hex = 64 chars
      expect(result.executedPrice).toBeGreaterThan(0);
      expect(result.actualOutput).toBeGreaterThan(0);
    });

    it('should generate unique transaction hashes', async () => {
      const results = await Promise.all(
        Array.from({ length: 10 }, () => router.executeSwap('raydium', 'SOL', 'USDC', 1, 100))
      );

      const txHashes = results.map(r => r.txHash);
      const uniqueHashes = new Set(txHashes);
      expect(uniqueHashes.size).toBe(10);
    });

    it('should simulate realistic execution time', async () => {
      const start = Date.now();
      await router.executeSwap('meteora', 'SOL', 'USDC', 1, 100);
      const duration = Date.now() - start;

      // Should take between 2-3 seconds
      expect(duration).toBeGreaterThanOrEqual(2000);
      expect(duration).toBeLessThan(3500);
    });
  });

  describe('checkSlippage', () => {
    it('should accept output within slippage tolerance', () => {
      const expectedOutput = 100;
      const actualOutput = 99.5; // 0.5% slippage
      const tolerance = 0.01; // 1% tolerance

      const result = router.checkSlippage(expectedOutput, actualOutput, tolerance);
      expect(result).toBe(true);
    });

    it('should reject output exceeding slippage tolerance', () => {
      const expectedOutput = 100;
      const actualOutput = 98.5; // 1.5% slippage
      const tolerance = 0.01; // 1% tolerance

      const result = router.checkSlippage(expectedOutput, actualOutput, tolerance);
      expect(result).toBe(false);
    });

    it('should accept exact minimum acceptable output', () => {
      const expectedOutput = 100;
      const tolerance = 0.01;
      const actualOutput = expectedOutput * (1 - tolerance); // Exactly at threshold

      const result = router.checkSlippage(expectedOutput, actualOutput, tolerance);
      expect(result).toBe(true);
    });
  });
});
