import { useEffect, useRef, useCallback, useState } from 'react';
import { useCiciStore } from '../stores/useCiciStore';

interface WSMessage {
  type: string;
  payload?: Record<string, unknown>;
  requestId?: string;
  timestamp?: number;
}

export function useWebSocket({ url }: { url: string }) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const messageQueueRef = useRef<WSMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  const {
    setWsConnected,
    setBackendStatus,
    addMessage,
    updateStreamingMessage,
  } = useCiciStore();

  const sendMessage = useCallback((message: WSMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    } else {
      messageQueueRef.current.push(message);
    }
  }, []);

  const flushMessageQueue = useCallback(() => {
    while (messageQueueRef.current.length > 0 && wsRef.current?.readyState === WebSocket.OPEN) {
      const msg = messageQueueRef.current.shift();
      if (msg) {
        wsRef.current.send(JSON.stringify(msg));
      }
    }
  }, []);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN || wsRef.current?.readyState === WebSocket.CONNECTING) {
      return;
    }

    setBackendStatus('connecting');

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('[WS] Connected to', url);
        setIsConnected(true);
        setWsConnected(true);
        reconnectAttemptsRef.current = 0;
        flushMessageQueue();
      };

      ws.onclose = () => {
        console.log('[WS] Disconnected');
        setWsConnected(false);
        setBackendStatus('disconnected');

        if (reconnectAttemptsRef.current < 10) {
          const delay = 3000 * Math.pow(1.5, reconnectAttemptsRef.current);
          reconnectAttemptsRef.current++;
          console.log(`[WS] Reconnecting in ${delay}ms (attempt ${reconnectAttemptsRef.current})`);
          setTimeout(connect, delay);
        } else {
          setBackendStatus('error');
        }
      };

      ws.onerror = (error) => {
        console.error('[WS] Error:', error);
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          handleMessage(message);
        } catch (e) {
          console.error('[WS] Failed to parse message:', e);
        }
      };
    } catch (e) {
      console.error('[WS] Failed to create connection:', e);
      setBackendStatus('error');
    }
  }, [url, setBackendStatus, setWsConnected, flushMessageQueue]);

  const handleMessage = (message: { type: string; payload?: Record<string, unknown>; requestId?: string }) => {
    switch (message.type) {
      case 'system_status':
        console.log('[WS] System status:', message.payload);
        break;

      case 'status':
        console.log('[WS] Status:', message.payload?.message);
        if (message.payload?.status === 'processing') {
          useCiciStore.getState().setVoiceState('processing');
        }
        break;

      case 'speech_chunk':
        if (message.payload?.text) {
          updateStreamingMessage(message.payload.text as string);
        }
        if (message.payload?.isFinal) {
          addMessage({
            id: message.requestId || Date.now().toString(),
            sender: 'cici',
            text: message.payload.text as string,
            timestamp: new Date().toISOString(),
            agent: message.payload.pipelineStep as string,
            isStreaming: false,
          });
          useCiciStore.getState().setVoiceState('idle');
        }
        break;

      case 'speech_start':
        useCiciStore.getState().setVoiceState('tts_streaming');
        break;

      case 'speech_end':
        useCiciStore.getState().setVoiceState('idle');
        break;

      case 'state_update':
        if (message.payload?.state) {
          useCiciStore.getState().setVoiceState(message.payload.state as 'idle' | 'wake_word' | 'vad_listening' | 'stt_streaming' | 'processing' | 'tts_streaming' | 'error');
        }
        break;

      case 'automation_event':
        console.log('[WS] Automation:', message.payload);
        break;

      case 'telemetry':
        if (message.payload) {
          // telemetry is handled by a separate effect
        }
        break;

      case 'error':
        console.error('[WS] Error from server:', message.payload);
        useCiciStore.getState().setVoiceState('error');
        break;

      case 'pong':
        // Heartbeat response
        break;

      default:
        console.log('[WS] Unknown message type:', message.type, message);
    }
  };

  useEffect(() => {
    connect();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect]);

  const sendTextCommand = (text: string) => {
    sendMessage({
      type: 'text_input',
      payload: { text },
      requestId: crypto.randomUUID(),
      timestamp: Date.now(),
    });
  };

  const sendVoiceInput = (text: string) => {
    sendMessage({
      type: 'voice_input',
      payload: { text },
      requestId: crypto.randomUUID(),
      timestamp: Date.now(),
    });
  };

  const sendInterrupt = () => {
    sendMessage({
      type: 'interrupt',
      payload: {},
      requestId: crypto.randomUUID(),
      timestamp: Date.now(),
    });
  };

  const sendPing = () => {
    sendMessage({
      type: 'ping',
      payload: {},
      requestId: crypto.randomUUID(),
      timestamp: Date.now(),
    });
  };

  return {
    isConnected,
    sendMessage,
    sendTextCommand,
    sendVoiceInput,
    sendInterrupt,
    sendPing,
    reconnect: connect,
  };
}

export default useWebSocket;