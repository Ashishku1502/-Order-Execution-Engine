import { pool } from './connection.js';
import type { Order, OrderEvent, CreateOrderRequest, Quote } from '../types/index.js';

/**
 * Create a new order in the database
 */
export const createOrder = async (
  id: string,
  orderData: CreateOrderRequest
): Promise<Order> => {
  const query = `
    INSERT INTO orders (id, user_id, type, token_in, token_out, amount_in, slippage, status)
    VALUES ($1, $2, $3, $4, $5, $6, $7, 'created')
    RETURNING *
  `;
  
  const values = [
    id,
    orderData.userId,
    orderData.type,
    orderData.tokenIn,
    orderData.tokenOut,
    orderData.amountIn,
    orderData.slippage,
  ];

  const result = await pool.query(query, values);
  return mapRowToOrder(result.rows[0]);
};

/**
 * Update order status and related fields
 */
export const updateOrder = async (
  orderId: string,
  updates: Partial<Order>
): Promise<Order | null> => {
  const fields: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  if (updates.status !== undefined) {
    fields.push(`status = $${paramIndex++}`);
    values.push(updates.status);
  }
  if (updates.attempts !== undefined) {
    fields.push(`attempts = $${paramIndex++}`);
    values.push(updates.attempts);
  }
  if (updates.error !== undefined) {
    fields.push(`error = $${paramIndex++}`);
    values.push(updates.error);
  }
  if (updates.executedPrice !== undefined) {
    fields.push(`executed_price = $${paramIndex++}`);
    values.push(updates.executedPrice);
  }
  if (updates.txHash !== undefined) {
    fields.push(`tx_hash = $${paramIndex++}`);
    values.push(updates.txHash);
  }
  if (updates.chosenDex !== undefined) {
    fields.push(`chosen_dex = $${paramIndex++}`);
    values.push(updates.chosenDex);
  }
  if (updates.raydiumQuote !== undefined) {
    fields.push(`raydium_quote = $${paramIndex++}`);
    values.push(JSON.stringify(updates.raydiumQuote));
  }
  if (updates.meteoraQuote !== undefined) {
    fields.push(`meteora_quote = $${paramIndex++}`);
    values.push(JSON.stringify(updates.meteoraQuote));
  }

  if (fields.length === 0) {
    return getOrderById(orderId);
  }

  values.push(orderId);
  const query = `
    UPDATE orders
    SET ${fields.join(', ')}
    WHERE id = $${paramIndex}
    RETURNING *
  `;

  const result = await pool.query(query, values);
  return result.rows.length > 0 ? mapRowToOrder(result.rows[0]) : null;
};

/**
 * Get order by ID
 */
export const getOrderById = async (orderId: string): Promise<Order | null> => {
  const query = 'SELECT * FROM orders WHERE id = $1';
  const result = await pool.query(query, [orderId]);
  return result.rows.length > 0 ? mapRowToOrder(result.rows[0]) : null;
};

/**
 * Get orders by user ID
 */
export const getOrdersByUserId = async (userId: string): Promise<Order[]> => {
  const query = 'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC';
  const result = await pool.query(query, [userId]);
  return result.rows.map(mapRowToOrder);
};

/**
 * Create an order event
 */
export const createOrderEvent = async (
  orderId: string,
  status: string,
  payload: Record<string, any>
): Promise<OrderEvent> => {
  const query = `
    INSERT INTO order_events (order_id, status, payload)
    VALUES ($1, $2, $3)
    RETURNING *
  `;
  
  const result = await pool.query(query, [orderId, status, JSON.stringify(payload)]);
  return mapRowToOrderEvent(result.rows[0]);
};

/**
 * Get order events by order ID
 */
export const getOrderEvents = async (orderId: string): Promise<OrderEvent[]> => {
  const query = 'SELECT * FROM order_events WHERE order_id = $1 ORDER BY created_at ASC';
  const result = await pool.query(query, [orderId]);
  return result.rows.map(mapRowToOrderEvent);
};

/**
 * Map database row to Order object
 */
const mapRowToOrder = (row: any): Order => ({
  id: row.id,
  userId: row.user_id,
  type: row.type,
  tokenIn: row.token_in,
  tokenOut: row.token_out,
  amountIn: Number.parseFloat(row.amount_in),
  slippage: Number.parseFloat(row.slippage),
  status: row.status,
  attempts: row.attempts,
  error: row.error,
  executedPrice: row.executed_price ? Number.parseFloat(row.executed_price) : undefined,
  txHash: row.tx_hash,
  chosenDex: row.chosen_dex,
  raydiumQuote: row.raydium_quote,
  meteoraQuote: row.meteora_quote,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

/**
 * Map database row to OrderEvent object
 */
const mapRowToOrderEvent = (row: any): OrderEvent => ({
  id: row.id,
  orderId: row.order_id,
  status: row.status,
  payload: row.payload,
  createdAt: row.created_at,
});
