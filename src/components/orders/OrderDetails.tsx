import { useEffect, useState, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { CheckCircle2, Clock, TrendingUp, Building2, Send, XCircle, Loader2 } from 'lucide-react';

interface WebSocketMessage {
  orderId: string;
  status: string;
  payload: Record<string, any>;
  timestamp: number;
}

interface OrderDetailsProps {
  orderId: string;
}

const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3000';

const statusConfig = {
  created: { label: 'Created', icon: Clock, color: 'bg-gray-500', progress: 0 },
  pending: { label: 'Pending', icon: Clock, color: 'bg-blue-500', progress: 20 },
  routing: { label: 'Routing', icon: TrendingUp, color: 'bg-purple-500', progress: 40 },
  building: { label: 'Building', icon: Building2, color: 'bg-yellow-500', progress: 60 },
  submitted: { label: 'Submitted', icon: Send, color: 'bg-orange-500', progress: 80 },
  confirmed: { label: 'Confirmed', icon: CheckCircle2, color: 'bg-green-500', progress: 100 },
  failed: { label: 'Failed', icon: XCircle, color: 'bg-red-500', progress: 100 },
};

export default function OrderDetails({ orderId }: OrderDetailsProps) {
  const [messages, setMessages] = useState<WebSocketMessage[]>([]);
  const [currentStatus, setCurrentStatus] = useState<string>('created');
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const ws = new WebSocket(`${WS_BASE_URL}/ws/order/${orderId}`);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('WebSocket connected');
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        setMessages(prev => [...prev, message]);
        setCurrentStatus(message.status);
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
    };

    return () => {
      ws.close();
    };
  }, [orderId]);

  const config = statusConfig[currentStatus as keyof typeof statusConfig] || statusConfig.created;
  const StatusIcon = config.icon;

  const renderPayload = (payload: Record<string, any>) => {
    if (payload.raydiumQuote && payload.meteoraQuote) {
      return (
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Raydium:</span>
            <span className="font-mono">
              {payload.raydiumQuote.estimatedOutput?.toFixed(4)} @ {payload.raydiumQuote.price?.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Meteora:</span>
            <span className="font-mono">
              {payload.meteoraQuote.estimatedOutput?.toFixed(4)} @ {payload.meteoraQuote.price?.toFixed(2)}
            </span>
          </div>
          {payload.chosenDex && (
            <div className="flex justify-between font-semibold">
              <span className="text-muted-foreground">Chosen:</span>
              <Badge variant="secondary">{payload.chosenDex.toUpperCase()}</Badge>
            </div>
          )}
        </div>
      );
    }

    if (payload.txHash) {
      return (
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">TX Hash:</span>
            <span className="font-mono text-xs truncate max-w-[200px]">{payload.txHash}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Executed Price:</span>
            <span className="font-mono">{payload.executedPrice?.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Actual Output:</span>
            <span className="font-mono">{payload.actualOutput?.toFixed(4)}</span>
          </div>
        </div>
      );
    }

    if (payload.error) {
      return (
        <div className="text-sm text-destructive">
          <p className="font-semibold">Error:</p>
          <p className="mt-1">{payload.error}</p>
          {payload.attempts && <p className="mt-1 text-muted-foreground">Attempts: {payload.attempts}</p>}
        </div>
      );
    }

    if (payload.msg) {
      return <p className="text-sm text-muted-foreground">{payload.msg}</p>;
    }

    return null;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <StatusIcon className={`h-6 w-6 ${config.color.replace('bg-', 'text-')}`} />
          <div>
            <h3 className="font-semibold">{config.label}</h3>
            <p className="text-xs text-muted-foreground">Order ID: {orderId.slice(0, 8)}...</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isConnected ? (
            <>
              <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs text-muted-foreground">Live</span>
            </>
          ) : (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Connecting...</span>
            </>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Progress</span>
          <span className="font-medium">{config.progress}%</span>
        </div>
        <Progress value={config.progress} className="h-2" />
      </div>

      <Separator />

      <div>
        <h4 className="text-sm font-semibold mb-3">Execution Timeline</h4>
        <ScrollArea className="h-[300px] pr-4">
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="flex items-center justify-center h-[200px] text-muted-foreground">
                <div className="text-center">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                  <p className="text-sm">Waiting for updates...</p>
                </div>
              </div>
            ) : (
              messages.map((message, index) => {
                const msgConfig = statusConfig[message.status as keyof typeof statusConfig];
                const MsgIcon = msgConfig?.icon || Clock;
                
                return (
                  <div key={index} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`rounded-full p-2 ${msgConfig?.color || 'bg-gray-500'}`}>
                        <MsgIcon className="h-4 w-4 text-white" />
                      </div>
                      {index < messages.length - 1 && (
                        <div className="w-0.5 h-full bg-border mt-2" />
                      )}
                    </div>
                    <div className="flex-1 pb-4">
                      <div className="flex items-center justify-between mb-1">
                        <Badge variant="outline">{msgConfig?.label || message.status}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(message.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      {renderPayload(message.payload)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
