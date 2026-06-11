<script setup lang="ts">
import { ref } from 'vue';
import ChatPanel from './ChatPanel.vue';

const visible = ref(false);
</script>

<template>
  <button
    class="floating-btn"
    :class="{ active: visible }"
    @click="visible = !visible"
    aria-label="打开AI助手"
  >
    <span class="halo" />
    <transition name="icon-flip" mode="out-in">
      <span v-if="!visible" key="chat" class="icon">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"
            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </span>
      <span v-else key="close" class="icon">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M4 4L16 16M16 4L4 16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
        </svg>
      </span>
    </transition>
  </button>

  <transition name="panel">
    <ChatPanel v-if="visible" @close="visible = false" />
  </transition>
</template>

<style scoped>
.floating-btn {
  position: fixed;
  right: 24px; bottom: 24px;
  width: 56px; height: 56px;
  border: none; border-radius: 50%;
  background: linear-gradient(135deg, #1a56db, #0ea5e9);
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 16px rgba(26,86,219,.45);
  transition: transform .2s cubic-bezier(.34,1.3,.64,1), box-shadow .2s;
  z-index: 9999;
  outline: none;
}
.floating-btn:hover { transform: scale(1.1); box-shadow: 0 8px 24px rgba(26,86,219,.55); }
.floating-btn:active { transform: scale(.94); }
.floating-btn.active { background: linear-gradient(135deg, #1e3a8a, #1a56db); }

.halo {
  position: absolute; inset: 0;
  border-radius: 50%;
  background: inherit;
  opacity: .4;
  animation: halo 2.4s ease-out infinite;
  pointer-events: none;
}
@keyframes halo {
  0%  { transform: scale(1); opacity: .4; }
  70%,100% { transform: scale(1.55); opacity: 0; }
}
.floating-btn.active .halo { animation: none; opacity: 0; }

.icon { position: relative; display: flex; align-items: center; justify-content: center; z-index: 1; }

/* 图标切换 */
.icon-flip-enter-active, .icon-flip-leave-active { transition: opacity .15s, transform .15s; }
.icon-flip-enter-from { opacity: 0; transform: scale(.6) rotate(-30deg); }
.icon-flip-leave-to  { opacity: 0; transform: scale(.6) rotate(30deg); }

/* 面板动画 */
.panel-enter-active { animation: slideUp .28s cubic-bezier(.34,1.3,.64,1); }
.panel-leave-active { animation: slideDown .2s ease-in; }
@keyframes slideUp   { from { opacity: 0; transform: translateY(20px) scale(.95); } to { opacity: 1; transform: none; } }
@keyframes slideDown { from { opacity: 1; transform: none; } to { opacity: 0; transform: translateY(12px) scale(.96); } }
</style>
