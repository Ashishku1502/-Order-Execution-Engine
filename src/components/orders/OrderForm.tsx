import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

const orderSchema = z.object({
  userId: z.string().uuid(),
  type: z.enum(['market']),
  tokenIn: z.string().min(1, 'Token In is required'),
  tokenOut: z.string().min(1, 'Token Out is required'),
  amountIn: z.coerce.number().positive('Amount must be positive'),
  slippage: z.coerce.number().min(0).max(1).default(0.01),
});

type OrderFormData = z.infer<typeof orderSchema>;

interface OrderFormProps {
  onOrderCreated: (orderId: string) => void;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function OrderForm({ onOrderCreated }: OrderFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const form = useForm<OrderFormData>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      userId: crypto.randomUUID(),
      type: 'market',
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amountIn: 1.5,
      slippage: 0.01,
    },
  });

  const onSubmit = async (data: OrderFormData) => {
    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/orders/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create order');
      }

      const result = await response.json();
      
      toast({
        title: 'Order Created',
        description: `Order ID: ${result.orderId}`,
      });

      onOrderCreated(result.orderId);
      
      // Generate new user ID for next order
      form.setValue('userId', crypto.randomUUID());
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to create order',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="tokenIn"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Token In</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select token to swap from" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="SOL">SOL (Solana)</SelectItem>
                  <SelectItem value="ETH">ETH (Ethereum)</SelectItem>
                  <SelectItem value="BTC">BTC (Bitcoin)</SelectItem>
                </SelectContent>
              </Select>
              <FormDescription>Token you want to swap from</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="tokenOut"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Token Out</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select token to receive" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="USDC">USDC</SelectItem>
                  <SelectItem value="USDT">USDT</SelectItem>
                </SelectContent>
              </Select>
              <FormDescription>Token you want to receive</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="amountIn"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Amount</FormLabel>
              <FormControl>
                <Input type="number" step="0.01" placeholder="1.5" {...field} />
              </FormControl>
              <FormDescription>Amount of tokens to swap</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="slippage"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Slippage Tolerance</FormLabel>
              <FormControl>
                <Input type="number" step="0.001" placeholder="0.01" {...field} />
              </FormControl>
              <FormDescription>
                Maximum acceptable slippage (0.01 = 1%)
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isSubmitting ? 'Creating Order...' : 'Execute Market Order'}
        </Button>
      </form>
    </Form>
  );
}
