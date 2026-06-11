import { ref } from 'vue';
import { chatStreamApi } from '#/api/chat';

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const STORAGE_KEY = 'agent_chat_history';

const messages = ref<Message[]>((() => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
  catch { return []; }
})());

const loading = ref(false);
let currentAbort: (() => void) | null = null;

export function useChat() {
  const abort = () => {
    currentAbort?.();
    currentAbort = null;
    loading.value = false;
  };

  const send = async (text: string) => {
    if (!text.trim() || loading.value) return;

    messages.value.push({ role: 'user', content: text });
    loading.value = true;
    const idx = messages.value.length;
    messages.value.push({ role: 'assistant', content: '' });

    const history = messages.value.slice(0, -1);

    const { cancel } = chatStreamApi(
      { q: text, history },
      {
        onMessage: (data) => {
          const cur = messages.value[idx];
          if (!cur) return;
          cur.content += data;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.value));
        },
        onDone: () => {
          loading.value = false;
          currentAbort = null;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.value));
        },
        onError: () => {
          loading.value = false;
          currentAbort = null;
          const cur = messages.value[idx];
          if (cur && !cur.content) cur.content = '请求失败，请稍后重试。';
          localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.value));
        },
      },
    );
    currentAbort = cancel;
  };

  const clearHistory = () => {
    abort();
    messages.value = [];
    localStorage.removeItem(STORAGE_KEY);
  };

  return { messages, loading, send, abort, clearHistory };
}
