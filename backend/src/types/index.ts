// Type definitions for the DEX Order Execution System

export type OrderType = 'market' | 'limit' | 'sniper';

export type OrderStatus = 
  | 'created'
  | 'pending'
  | 'routing'
  | 'building'
  | 'submitted'
  | 'confirmed'
  | 'failed';

export type DexName = 'raydium' | 'meteora';

export interface Quote {
  price: number;
  fee: number;
  dex: DexName;
  estimatedOutput: number;
}

export interface ExecResult {
  txHash: string;
  executedPrice: number;
  actualOutput: number;
}

export interface Order {
  id: string;
  userId: string;
  type: OrderType;
  tokenIn: string;
  tokenOut: string;
  amountIn: number;
  slippage: number;
  status: OrderStatus;
  attempts: number;
  error?: string;
  executedPrice?: number;
  txHash?: string;
  chosenDex?: DexName;
  raydiumQuote?: Quote;
  meteoraQuote?: Quote;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderEvent {
  id: number;
  orderId: string;
  status: OrderStatus;
  payload: Record<string, any>;
  createdAt: Date;
}

export interface CreateOrderRequest {
  userId: string;
  type: OrderType;
  tokenIn: string;
  tokenOut: string;
  amountIn: number;
  slippage: number;
}

export interface CreateOrderResponse {
  orderId: string;
}

export interface WebSocketMessage {
  orderId: string;
  status: OrderStatus;
  payload: Record<string, any>;
  timestamp: number;
}

export interface JobData {
  orderId: string;
  order: CreateOrderRequest;
}

export interface RoutingPayload {
  msg?: string;
  raydiumQuote?: Quote;
  meteoraQuote?: Quote;
  chosenDex?: DexName;
  chosenQuote?: Quote;
}

export interface ConfirmedPayload {
  txHash: string;
  executedPrice: number;
  actualOutput: number;
}

export interface FailedPayload {
  error: string;
  attempts: number;
}
