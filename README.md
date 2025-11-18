```markdown
# DEX Order Execution System

## Product Overview

A high-performance DEX (Decentralized Exchange) order execution system built for low-latency, reliable market order execution on Solana. It provides real-time WebSocket streaming, scalable queue processing with BullMQ, and a mock DEX router for testing routing logic across Raydium & Meteora. Designed for traders and dev teams who need deterministic order lifecycles, slippage protection, and observability.

Live demo: https://app-7nb74kg505c1.appmedo.com

**Order Type Chosen:** Market Order

**Why:** Market orders demonstrate immediate execution, which exercises routing, concurrency, and real-time WebSocket lifecycle updates — the core evaluation criteria.

**How to Extend:** Add a watcher service that monitors quotes and enqueues limit orders once target price conditions are met; for sniper orders, add a blockchain event listener that triggers immediate market execution at token launch.

## Key Features

- ⚡ Real-time order execution with WebSocket streaming
- 🔄 BullMQ queue processing with 10 concurrent workers
- 📊 Mock DEX routing (Raydium & Meteora) with price comparison
- 🎯 Slippage protection and retry logic with exponential backoff
- 📈 Order lifecycle tracking (pending → routing → building → submitted → confirmed)
- 💾 PostgreSQL persistence for order history
- 🎨 Modern React dashboard with real-time updates
- 🧪 Comprehensive test suite (10+ unit tests)

## Architecture

### Backend (Node.js + TypeScript)
- **Fastify** - Fast HTTP server with WebSocket support
- **BullMQ** - Redis-based queue for order processing
- **PostgreSQL** - Order history and persistence
- **Mock DEX Router** - Simulates Raydium & Meteora quotes

### Frontend (React + TypeScript)
- **React** - Modern UI framework
- **shadcn/ui** - Beautiful component library
- **Tailwind CSS** - Utility-first styling
- **WebSocket Client** - Real-time order updates

## Quick Start

See [QUICKSTART.md](./docs/QUICKSTART.md) for a 5-minute setup guide.

## Documentation

- 📖 [Complete Technical Documentation](./backend/README.md)
- 🚀 [Quick Start Guide](./docs/QUICKSTART.md)
- 🎬 [Demo Script](./docs/DEMO_SCRIPT.md)
- ✅ [Deliverables Checklist](./docs/DELIVERABLES.md)
- 📝 [Project Summary](./docs/SUMMARY.md)
- 🗂️ [Documentation Index](./docs/INDEX.md)

## Project Info

## Project Directory

```
├── README.md                    # Project documentation
├── docker-compose.yml           # Docker services configuration
├── backend/                     # Backend API and worker
│   ├── src/
│   │   ├── server.ts           # Fastify server + WebSocket
│   │   ├── workers/            # BullMQ worker
│   │   ├── dex/                # Mock DEX router
│   │   ├── db/                 # PostgreSQL ORM
│   │   ├── types/              # TypeScript types
│   │   └── __tests__/          # Unit tests
│   ├── migrations/             # Database migrations
│   ├── Dockerfile              # Backend container
│   └── postman_collection.json # API testing
├── src/                        # Frontend React app
│   ├── pages/                  # Page components
│   │   └── OrderDashboard.tsx  # Main dashboard
│   ├── components/             # UI components
│   │   ├── orders/             # Order-specific components
│   │   └── ui/                 # shadcn/ui components
│   ├── routes.tsx              # Routing configuration
│   └── main.tsx                # Entry point
├── docs/                       # Documentation
│   ├── QUICKSTART.md           # 5-minute setup guide
│   ├── DEMO_SCRIPT.md          # Demo instructions
│   ├── DELIVERABLES.md         # Requirements checklist
│   └── SUMMARY.md              # Project summary
└── public/                     # Static assets
```

## Tech Stack

### Backend
- **Node.js 20+** with TypeScript
- **Fastify** - Fast web framework
- **@fastify/websocket** - WebSocket support
- **BullMQ** - Redis-based queue
- **ioredis** - Redis client
- **PostgreSQL** - Database
- **pg** - PostgreSQL client
- **Zod** - Schema validation
- **Pino** - Logging
- **Jest** - Testing

### Frontend
- **React 18** with TypeScript
- **Vite** - Build tool
- **shadcn/ui** - Component library
- **Tailwind CSS** - Styling
- **React Hook Form** - Form handling
- **Lucide React** - Icons

### DevOps
- **Docker** & **Docker Compose**
- **Redis** - Message broker
- **PostgreSQL** - Database

## Development Setup

### Prerequisites
- Node.js ≥ 20
- npm ≥ 10
- Docker & Docker Compose (for local development)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd app-7nb74kg505c1
   ```

2. **Install frontend dependencies**
   ```bash
   npm install
   ```

3. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   cd ..
   ```

4. **Start services with Docker**
   ```bash
   docker-compose up -d
   ```

5. **Run database migrations**
   ```bash
   cd backend
   npm run migrate
   ```

6. **Start the frontend**
   ```bash
   npm run dev -- --host 127.0.0.1
   ```

The application will be available at:
- Frontend (local): http://127.0.0.1:5173
- Backend API: http://localhost:3000
- WebSocket: ws://localhost:3000

Hosted / Live Demo:
- Live app: https://app-7nb74kg505c1.appmedo.com

## Testing

### Backend Tests
```bash
cd backend
npm test
```

### Frontend Linting
```bash
npm run lint
```

## API Endpoints

### REST API
- `GET /health` - Health check
- `POST /api/orders/execute` - Create and execute order
- `GET /api/orders/:orderId` - Get order details
- `GET /api/orders/user/:userId` - Get user's orders

### WebSocket
- `ws://localhost:3000/ws/order/:orderId` - Real-time order updates

## Order Lifecycle

1. **pending** - Order queued in BullMQ
2. **routing** - Fetching quotes from Raydium & Meteora
3. **building** - Building transaction
4. **submitted** - Transaction submitted to DEX
5. **confirmed** - Transaction confirmed (success)
6. **failed** - Transaction failed (after retries)

## Performance

- **Throughput**: ~100 orders/minute
- **Concurrency**: 10 concurrent workers
- **Retry Logic**: 3 attempts with exponential backoff
- **Slippage Protection**: Configurable per order (default 1%)

## Postman Collection

Import `backend/postman_collection.json` into Postman to test the API endpoints.

## Deployment

See [backend/README.md](https://github.com/Ashishku1502/-Order-Execution-Engine) for deployment instructions to Railway, Render, or Fly.io.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

MIT

```
