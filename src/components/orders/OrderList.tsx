import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ExternalLink } from 'lucide-react';

interface Order {
  id: string;
  userId: string;
  type: string;
  tokenIn: string;
  tokenOut: string;
  amountIn: number;
  slippage: number;
  status: string;
  executedPrice?: number;
  txHash?: string;
  chosenDex?: string;
  createdAt: string;
}

interface OrderListProps {
  refreshTrigger: number;
  onSelectOrder: (orderId: string) => void;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const statusColors: Record<string, string> = {
  created: 'bg-gray-500',
  pending: 'bg-blue-500',
  routing: 'bg-purple-500',
  building: 'bg-yellow-500',
  submitted: 'bg-orange-500',
  confirmed: 'bg-green-500',
  failed: 'bg-red-500',
};

export default function OrderList({ refreshTrigger, onSelectOrder }: OrderListProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchOrders();
  }, [refreshTrigger]);

  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      // In a real app, you'd fetch orders for a specific user
      // For demo purposes, we'll show a message
      setOrders([]);
      toast({
        title: 'Info',
        description: 'Order history will be populated as you create orders',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch orders',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[400px] text-muted-foreground">
        <p className="text-lg font-medium">No orders yet</p>
        <p className="text-sm mt-2">Create your first order to see it here</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order ID</TableHead>
            <TableHead>Pair</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>DEX</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            <TableRow key={order.id}>
              <TableCell className="font-mono text-xs">
                {order.id.slice(0, 8)}...
              </TableCell>
              <TableCell>
                {order.tokenIn} → {order.tokenOut}
              </TableCell>
              <TableCell>{order.amountIn}</TableCell>
              <TableCell>
                <Badge 
                  variant="secondary" 
                  className={statusColors[order.status] || 'bg-gray-500'}
                >
                  {order.status}
                </Badge>
              </TableCell>
              <TableCell>
                {order.chosenDex ? (
                  <Badge variant="outline">{order.chosenDex.toUpperCase()}</Badge>
                ) : (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell>
                {order.executedPrice ? (
                  <span className="font-mono">{order.executedPrice.toFixed(2)}</span>
                ) : (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {new Date(order.createdAt).toLocaleString()}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onSelectOrder(order.id)}
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
