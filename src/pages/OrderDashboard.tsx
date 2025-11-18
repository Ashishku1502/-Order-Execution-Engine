import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import OrderForm from '@/components/orders/OrderForm';
import OrderList from '@/components/orders/OrderList';
import OrderDetails from '@/components/orders/OrderDetails';

export default function OrderDashboard() {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleOrderCreated = (orderId: string) => {
    setSelectedOrderId(orderId);
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold">DEX Order Execution</h1>
          <p className="text-muted-foreground mt-2">
            Real-time order execution with intelligent routing across Raydium & Meteora
          </p>
        </div>
      </div>

      <Tabs defaultValue="create" className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="create">Create Order</TabsTrigger>
          <TabsTrigger value="history">Order History</TabsTrigger>
        </TabsList>

        <TabsContent value="create" className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>New Market Order</CardTitle>
                <CardDescription>
                  Submit a market order for immediate execution
                </CardDescription>
              </CardHeader>
              <CardContent>
                <OrderForm onOrderCreated={handleOrderCreated} />
              </CardContent>
            </Card>

            {selectedOrderId && (
              <Card>
                <CardHeader>
                  <CardTitle>Order Execution</CardTitle>
                  <CardDescription>
                    Real-time lifecycle updates via WebSocket
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <OrderDetails orderId={selectedOrderId} />
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Order History</CardTitle>
              <CardDescription>
                View all submitted orders and their execution status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OrderList 
                refreshTrigger={refreshTrigger}
                onSelectOrder={setSelectedOrderId}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
