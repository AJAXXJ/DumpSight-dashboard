<script setup lang="ts">
import { ref, nextTick, watch } from 'vue';
import { MdPreview } from 'md-editor-v3';
import 'md-editor-v3/lib/preview.css';
import { useChat } from './useChat';
const emit = defineEmits(['close']);
const input = ref('');
const messagesRef = ref<HTMLElement | null>(null);
const { messages, send, abort, loading, clearHistory } = useChat();

const handleSend = () => {
  if (!input.value.trim()) return;
  send(input.value);
  input.value = '';
};

watch(messages, async () => {
  await nextTick();
  if (messagesRef.value) {
    messagesRef.value.scrollTop = messagesRef.value.scrollHeight;
  }
}, { deep: true });
</script>

<template>
  <div class="chat-panel">
    <!-- 头部 -->
    <div class="header">
      <div class="header-left">
        <div class="avatar-ring">
          <span>Chat</span>
        </div>
        <div>
          <div class="title">AI 小助手</div>
          <div class="status">
            <span class="status-dot" />
            在线
          </div>
        </div>
      </div>
      <div class="header-actions">
        <a-tooltip title="清空聊天记录">
          <button class="action-btn" @click="clearHistory">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
              <path d="M10 11v6M14 11v6" />
              <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
            </svg>
          </button>
        </a-tooltip>
        <button class="action-btn" @click="emit('close')">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M1 1L13 13M13 1L1 13" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
        </button>
      </div>
    </div>

    <!-- 消息区 -->
    <div class="messages" ref="messagesRef">
      <div v-if="!messages.length" class="welcome">
        <div class="welcome-icon">✦</div>
        <p>你好！有什么我可以帮助你的？</p>
      </div>

      <div v-for="(msg, i) in messages" :key="i" :class="['msg-row', msg.role]">
        <div class="msg-avatar" :class="{ 'user-avatar': msg.role === 'user' }">
          {{ msg.role === 'user' ? '我' : 'AI' }}
        </div>

        <div class="bubble">
          <span v-if="msg.role === 'assistant' && loading && i === messages.length - 1 && !msg.content" class="typing">
            <span /><span /><span />
          </span>
          <MdPreview v-else-if="msg.role === 'assistant'" :modelValue="msg.content" previewTheme="default"
            style="background: transparent; padding: 0;" />
          <template v-else>{{ msg.content }}</template>
        </div>

      </div>
    </div>

    <!-- 输入区 -->
    <div class="input-area">
      <input v-model="input" class="chat-input" placeholder="输入你的问题…" :disabled="loading"
        @keydown.enter.exact.prevent="handleSend" />

      <button class="send-btn" :disabled="!input.trim() && !loading" @click="loading ? abort() : handleSend()">
        <svg v-if="!loading" width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M22 2L11 13M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round"
            stroke-linejoin="round" />
        </svg>
        <!-- loading 时显示停止图标 -->
        <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <rect x="4" y="4" width="16" height="16" rx="2" />
        </svg>
      </button>

    </div>
  </div>
</template>

<style scoped>
/* ── 整体面板 ── */
.chat-panel {
  position: fixed;
  right: 24px;
  bottom: 96px;
  width: 480px;
  height: 580px;
  background: #fff;
  border-radius: 20px;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, .06), 0 24px 48px rgba(0, 0, 0, .14);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  z-index: 9998;
}

/* ── 头部 ── */
.header {
  padding: 14px 16px;
  background: linear-gradient(135deg, #1a56db, #0ea5e9);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.avatar-ring {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(255, 255, 255, .2);
  border: 2px solid rgba(255, 255, 255, .5);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
}

.title {
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.3;
}

.status {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: rgba(255, 255, 255, .8);
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #4ade80;
  box-shadow: 0 0 0 2px rgba(74, 222, 128, .35);
}

.header-actions {
  display: flex;
  gap: 6px;
}

.action-btn {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, .15);
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background .18s;
}

.action-btn:hover {
  background: rgba(255, 255, 255, .28);
}

/* ── 消息区 ── */
.messages {
  flex: 1;
  padding: 16px 14px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: #f8fafc;
  scroll-behavior: smooth;
}

.messages::-webkit-scrollbar {
  width: 4px;
}

.messages::-webkit-scrollbar-thumb {
  background: #d1d5db;
  border-radius: 4px;
}

/* 欢迎页 */
.welcome {
  margin: auto;
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
}

.welcome-icon {
  font-size: 28px;
  color: #1a56db;
  margin-bottom: 8px;
  animation: pulse 2.4s ease-in-out infinite;
}

@keyframes pulse {

  0%,
  100% {
    transform: scale(1);
    opacity: .8;
  }

  50% {
    transform: scale(1.15);
    opacity: 1;
  }
}

/* 消息行 */
.msg-row {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  animation: fadeIn .22s ease;
}

.msg-row.user {
  flex-direction: row-reverse;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(6px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.msg-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(135deg, #1a56db, #0ea5e9);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.user-avatar {
  background: linear-gradient(135deg, #7c3aed, #a855f7);
}

.bubble {
  max-width: 380px;
  padding: 10px 13px;
  border-radius: 16px;
  font-size: 13.5px;
  line-height: 1.6;
  word-break: break-word;
  white-space: pre-wrap;
  background: #fff;
  color: #1e293b;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 4px rgba(0, 0, 0, .05);
}

.msg-row.user .bubble {
  background: linear-gradient(135deg, #1a56db, #0ea5e9);
  color: #fff;
  border: none;
  box-shadow: 0 2px 8px rgba(26, 86, 219, .3);
  white-space: pre-wrap;
}

/* ── MdPreview 样式覆盖 ── */
/* 核心：清掉 MdPreview 内部所有默认间距 */
.bubble :deep(.md-editor-preview-wrapper) {
  padding: 0 !important;
  background: transparent;
}

.bubble :deep(.md-editor-preview) {
  padding: 0 !important;
  font-size: 13.5px;
  line-height: 1.5;
  color: #1e293b;
}

/* 清掉所有块级元素的 margin */
.bubble :deep(.md-editor-preview > *) {
  margin-top: 0 !important;
  margin-bottom: 4px !important;
}

.bubble :deep(.md-editor-preview > *:last-child) {
  margin-bottom: 0 !important;
}

/* 段落 */
.bubble :deep(p) {
  margin: 0 0 2px !important;
}

.bubble :deep(p:last-child) {
  margin-bottom: 0 !important;
}

/* 标题 */
.bubble :deep(h1),
.bubble :deep(h2),
.bubble :deep(h3),
.bubble :deep(h4) {
  margin: 4px 0 2px !important;
  padding: 0 !important;
  font-size: 14px;
  font-weight: 600;
  border-bottom: none !important;
  /* MdPreview h1/h2 默认有下边框 */
}

/* 列表 */
.bubble :deep(ul),
.bubble :deep(ol) {
  margin: 2px 0 !important;
  padding-left: 16px !important;
}

.bubble :deep(li) {
  margin: 0 !important;
  padding: 0 !important;
}

/* 分割线 */
.bubble :deep(hr) {
  margin: 4px 0 !important;
  border-color: #e2e8f0;
}

/* 代码块 */
.bubble :deep(pre) {
  margin: 4px 0 !important;
  padding: 8px 12px !important;
  border-radius: 8px;
  font-size: 12px;
  background: #1e293b;
  color: #e2e8f0;
}

.bubble :deep(pre code) {
  background: none !important;
  padding: 0 !important;
  color: inherit;
}

/* 行内代码 */
.bubble :deep(code) {
  background: #f1f5f9 !important;
  padding: 1px 4px !important;
  border-radius: 4px;
  font-size: 12px;
}

/* 表格 */
.bubble :deep(table) {
  margin: 4px 0 !important;
  border-collapse: collapse;
  font-size: 12.5px;
  width: 100%;
}

.bubble :deep(th),
.bubble :deep(td) {
  border: 1px solid #e2e8f0;
  padding: 3px 8px !important;
}

.bubble :deep(th) {
  background: #f1f5f9;
  font-weight: 600;
}

/* blockquote */
.bubble :deep(blockquote) {
  margin: 2px 0 !important;
  padding: 2px 10px !important;
  border-left: 3px solid #1a56db;
  color: #64748b;
}

/* 打字动画 */
.typing {
  display: flex;
  align-items: center;
  gap: 4px;
}

.typing span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #94a3b8;
  animation: bounce 1.2s ease-in-out infinite;
}

.typing span:nth-child(2) {
  animation-delay: .2s;
}

.typing span:nth-child(3) {
  animation-delay: .4s;
}

@keyframes bounce {

  0%,
  60%,
  100% {
    transform: translateY(0);
  }

  30% {
    transform: translateY(-5px);
  }
}

/* ── 输入区 ── */
.input-area {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: #fff;
  border-top: 1px solid #e2e8f0;
  flex-shrink: 0;
}

.chat-input {
  flex: 1;
  height: 38px;
  padding: 0 12px;
  border: 1.5px solid #e2e8f0;
  border-radius: 20px;
  font-size: 13.5px;
  color: #1e293b;
  background: #f8fafc;
  outline: none;
  font-family: inherit;
  transition: border-color .18s, box-shadow .18s;
}

.chat-input::placeholder {
  color: #94a3b8;
}

.chat-input:focus {
  border-color: #1a56db;
  background: #fff;
  box-shadow: 0 0 0 3px rgba(26, 86, 219, .1);
}

.chat-input:disabled {
  opacity: .6;
  cursor: not-allowed;
}

.send-btn {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: none;
  background: linear-gradient(135deg, #1a56db, #0ea5e9);
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(26, 86, 219, .35);
  transition: transform .15s, box-shadow .15s, opacity .15s;
}

.send-btn:hover:not(:disabled) {
  transform: scale(1.08);
  box-shadow: 0 4px 14px rgba(26, 86, 219, .45);
}

.send-btn:active:not(:disabled) {
  transform: scale(.95);
}

.send-btn:disabled {
  opacity: .45;
  cursor: not-allowed;
  box-shadow: none;
}

.spin {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, .4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin .7s linear infinite;
  display: inline-block;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
