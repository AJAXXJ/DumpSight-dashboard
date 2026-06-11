import { dpdkRequestClient } from '#/api/request';
import type { Message } from '#/components/AgentChat/useChat';

export namespace ChatApi {
  export interface StreamParams {
    q: string;
  }

  export interface ChatResponse {
    message: string;
  }
}

// 普通接口
export async function chatApi(params: ChatApi.StreamParams) {
  return dpdkRequestClient.get<ChatApi.ChatResponse>('/dpdk/chat', {
    params,
  });
}

export function chatStreamApi(
  params: { q: string; history: Message[] },
  handlers: {
    onMessage: (data: string) => void;
    onDone: () => void;
    onError: () => void;
  },
): { cancel: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);

  const cancel = () => {
    controller.abort();
    clearTimeout(timer);
  };

  (async () => {
    try {
      const res = await fetch('/dpdk/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: params.q, history: params.history }),
        signal: controller.signal,
      });

      if (!res.ok) { handlers.onError(); return; }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop()!;
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            handlers.onMessage(line.slice(6).replace(/\\n/g, '\n'));
          } else if (line.startsWith('event: done')) {
            handlers.onDone();
            return;
          }
        }
      }
      handlers.onDone();
    } catch (e: any) {
      if (e.name === 'AbortError') {
        handlers.onMessage('\n\n[已中断]');
      }
      handlers.onError();
    } finally {
      clearTimeout(timer);
    }
  })();

  return { cancel };
}
