# Welcome to Your Miaoda Project
Miaoda Application Link URL
    URL:https://medo.dev/projects/app-7nb74kg505c1

# DEX Order Execution System

A high-performance order execution system for decentralized exchanges (DEX) with real-time WebSocket streaming, intelligent routing, and queue-based processing.

## 🎯 Order Type Selection

**Chosen Order Type:** Market Order

**Rationale:** Market orders demonstrate immediate execution, which exercises routing, concurrency, and real-time WebSocket lifecycle updates — the core evaluation criteria. Market orders provide the best showcase for:
- Real-time price discovery across multiple DEXes
- Immediate execution with slippage protection
- Concurrent order processing capabilities
- Live status streaming via WebSocket

**Extension Path:**
- **Limit Orders:** Add a watcher service that monitors quotes and enqueues limit orders once target price conditions are met
- **Sniper Orders:** Add a blockchain event listener that triggers immediate market execution at token launch

## 🏗️ Architecture

### High-Level Flow

```
Client → POST /api/orders/execute → Server validates → Returns { orderId }
                                   ↓
                            Enqueue to BullMQ (Redis)
                                   ↓
                    Worker processes with concurrency = 10
                                   ↓
        Lifecycle: pending → routing → building → submitted → confirmed/failed
                                   ↓
                WebSocket streams updates to connected clients
```

### Technology Stack

- **Runtime:** Node.js 20+ with TypeScript
- **Web Framework:** Fastify with @fastify/websocket
- **Queue:** BullMQ with Redis
- **Database:** PostgreSQL
- **Logging:** Pino with pretty printing
- **Testing:** Jest with ts-jest
- **Validation:** Zod schemas

### Key Features

✅ **Real-time WebSocket Streaming** - Live order lifecycle updates  
✅ **Intelligent DEX Routing** - Compares Raydium & Meteora quotes  
✅ **Slippage Protection** - Configurable tolerance with automatic rejection  
✅ **Retry Logic** - Exponential backoff with 3 attempts  
✅ **Concurrent Processing** - 10 workers, ~100 orders/minute throughput  
✅ **Comprehensive Logging** - Full audit trail in database  
✅ **Production-Ready** - Docker Compose setup with health checks  

## 📊 Database Schema

### Orders Table
```sql
CREATE TABLE orders (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL DEFAULT 'market',
  token_in TEXT NOT NULL,
  token_out TEXT NOT NULL,
  amount_in NUMERIC(20, 8) NOT NULL,
  slippage NUMERIC(5, 4) NOT NULL DEFAULT 0.01,
  status TEXT NOT NULL DEFAULT 'created',
  attempts INT DEFAULT 0,
  error TEXT,
  executed_price NUMERIC(20, 8),
  tx_hash TEXT,
  chosen_dex TEXT,
  raydium_quote JSONB,
  meteora_quote JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Order Events Table
```sql
CREATE TABLE order_events (
  id BIGSERIAL PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  payload JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- pnpm/npm

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd backend

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start infrastructure (Redis + PostgreSQL)
docker-compose up -d redis postgres

# Wait for services to be healthy
docker-compose ps
```

### Development

```bash
# Terminal 1: Start the API server
npm run dev

# Terminal 2: Start the worker
npm run worker

# Terminal 3: Run tests
npm test
```

### Production Deployment

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down
```

## 📡 API Endpoints

### POST /api/orders/execute

Create and execute a market order.

**Request Body:**
```json
{
  "userId": "uuid",
  "type": "market",
  "tokenIn": "SOL",
  "tokenOut": "USDC",
  "amountIn": 1.5,
  "slippage": 0.01
}
```

**Response:**
```json
{
  "orderId": "uuid"
}
```

### GET /api/orders/:orderId

Retrieve order details by ID.

**Response:**
```json
{
  "id": "uuid",
  "userId": "uuid",
  "type": "market",
  "tokenIn": "SOL",
  "tokenOut": "USDC",
  "amountIn": 1.5,
  "slippage": 0.01,
  "status": "confirmed",
  "txHash": "abc123...",
  "executedPrice": 99.75,
  "chosenDex": "meteora",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:05Z"
}
```

### GET /api/users/:userId/orders

Retrieve all orders for a user.

### GET /health

Health check endpoint.

## 🔌 WebSocket Protocol

### Connection

```
ws://localhost:3000/ws/order/:orderId
```

### Message Format

```json
{
  "orderId": "uuid",
  "status": "pending|routing|building|submitted|confirmed|failed",
  "payload": {
    "msg": "Status message",
    "...": "Additional data"
  },
  "timestamp": 1234567890
}
```

### Lifecycle Stages

1. **pending** - Order queued and ready for processing
2. **routing** - Fetching quotes from Raydium and Meteora
3. **building** - Building transaction for execution
4. **submitted** - Transaction submitted to blockchain
5. **confirmed** - Transaction confirmed with txHash
6. **failed** - Execution failed with error details

### Example Messages

**Routing Stage:**
```json
{
  "orderId": "abc-123",
  "status": "routing",
  "payload": {
    "msg": "Route selected based on best price",
    "raydiumQuote": {
      "price": 100.2,
      "fee": 0.003,
      "dex": "raydium",
      "estimatedOutput": 149.85
    },
    "meteoraQuote": {
      "price": 99.7,
      "fee": 0.002,
      "dex": "meteora",
      "estimatedOutput": 149.40
    },
    "chosenDex": "raydium",
    "chosenQuote": { ... }
  },
  "timestamp": 1234567890
}
```

**Confirmed Stage:**
```json
{
  "orderId": "abc-123",
  "status": "confirmed",
  "payload": {
    "txHash": "abc123def456...",
    "executedPrice": 99.75,
    "actualOutput": 149.625
  },
  "timestamp": 1234567895
}
```

## 🧪 Testing

### Run All Tests

```bash
npm test
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Test Coverage

```bash
npm test -- --coverage
```

### Test Suites

1. **MockDexRouter Tests** - Quote generation, price variance, execution simulation
2. **Worker Tests** - Lifecycle stages, retry logic, error handling
3. **API Tests** - Endpoint validation, error responses
4. **WebSocket Tests** - Connection handling, message streaming
5. **Integration Tests** - End-to-end order execution flow

## 📦 Postman Collection

Import `postman_collection.json` into Postman to test the API.

**Collection includes:**
- Health check
- Create market orders (SOL/USDC, SOL/USDT, ETH/USDC)
- Get order by ID
- Get user orders
- WebSocket connection example

**Testing Concurrent Orders:**
1. Open Postman Collection Runner
2. Select "Create Market Order" requests
3. Set iterations to 3
4. Run collection to submit 3 concurrent orders
5. Open WebSocket connections for each orderId to see live updates

## 🔧 Configuration

### Environment Variables

```bash
# Server
PORT=3000
HOST=0.0.0.0
NODE_ENV=development

# Redis
REDIS_URL=redis://localhost:6379

# PostgreSQL
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=dex_orders
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres

# Queue
QUEUE_CONCURRENCY=10
```

### Performance Tuning

**Throughput Target:** ~100 orders/minute

**Current Configuration:**
- Worker concurrency: 10
- Rate limiter: 100 jobs per 60 seconds
- Mock execution time: 2-3 seconds per order

**Scaling Options:**
1. Increase `QUEUE_CONCURRENCY` for more parallel processing
2. Deploy multiple worker instances (horizontal scaling)
3. Reduce mock execution delays for testing
4. Optimize database queries with connection pooling

## 📝 Logging

### Log Levels

- **info** - Normal operations, order lifecycle events
- **error** - Failures, exceptions, retry attempts
- **debug** - Detailed execution traces (development only)

### Example Logs

```
[INFO] order abc-123: pending
[INFO] order abc-123: routing - raydium=100.2 meteora=99.7 -> chosen raydium
[INFO] order abc-123: building tx
[INFO] order abc-123: submitted
[INFO] order abc-123: confirmed txHash=abc123 executedPrice=99.75
```

## 🔐 Security Considerations

- Input validation with Zod schemas
- SQL injection protection via parameterized queries
- WebSocket connection limits and timeouts
- Rate limiting on API endpoints
- Environment variable management for secrets

## 🚢 Deployment

### Docker Compose (Recommended)

```bash
docker-compose up -d
```

### Manual Deployment

```bash
# Build TypeScript
npm run build

# Start services
npm start          # API server
npm run worker     # Worker process
```

### Cloud Deployment

**Recommended Platforms:**
- Railway (auto-deploy from Git)
- Render (free tier available)
- Fly.io (global edge deployment)
- AWS ECS/Fargate (production scale)

**Requirements:**
- Redis instance (managed or self-hosted)
- PostgreSQL database (managed recommended)
- Node.js 20+ runtime
- WebSocket support

## 📈 Monitoring

### Health Checks

```bash
curl http://localhost:3000/health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00Z",
  "services": {
    "database": "up",
    "redis": "up"
  }
}
```

### Metrics to Monitor

- Order processing rate (orders/minute)
- Average execution time
- Success/failure ratio
- Queue depth
- WebSocket connection count
- Database connection pool usage

## 🐛 Troubleshooting

### Common Issues

**Database connection failed**
```bash
# Check PostgreSQL is running
docker-compose ps postgres

# View logs
docker-compose logs postgres

# Restart service
docker-compose restart postgres
```

**Redis connection failed**
```bash
# Check Redis is running
docker-compose ps redis

# Test connection
redis-cli ping

# Restart service
docker-compose restart redis
```

**Worker not processing jobs**
```bash
# Check worker logs
docker-compose logs worker

# Verify queue status
npm run dev  # In separate terminal, check logs

# Clear stuck jobs
redis-cli FLUSHDB  # WARNING: Clears all Redis data
```

## 🔄 Future Enhancements

### Limit Orders
- Add price monitoring service
- Implement conditional execution triggers
- Store limit order parameters in database
- Create scheduler for periodic price checks

### Sniper Orders
- Integrate blockchain event listeners
- Monitor token launch events
- Implement instant execution on detection
- Add priority fee management

### Real DEX Integration
- Replace MockDexRouter with actual SDKs
- Integrate Raydium SDK (@raydium-io/raydium-sdk)
- Integrate Meteora SDK
- Add Solana wallet management
- Implement transaction signing and submission

### Advanced Features
- Multi-hop routing (A → B → C)
- Gas price optimization
- MEV protection
- Order batching for efficiency
- Advanced analytics dashboard

## 📄 License

MIT

## 👥 Contributing

Contributions welcome! Please read CONTRIBUTING.md for guidelines.

## 📞 Support

For issues and questions:
- GitHub Issues: [repository-url]/issues
- Documentation: [repository-url]/wiki
- Email: support@example.com

---

**Built with ❤️ for high-performance DEX trading**
