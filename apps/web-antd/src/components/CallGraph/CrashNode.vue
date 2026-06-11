<template>
  <div class="crash-node">
    <Handle type="target" :position="Position.Top" />

    <!-- 崩溃图标 -->
    <div class="crash-node__icon">⚡</div>
    <div class="crash-node__label">{{ data.label }}</div>
    <div class="crash-node__addr">{{ data.address }}</div>

    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>

<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'

defineProps<{
  data: {
    label: string
    address: string
    threadId: string
  }
}>()
</script>

<style scoped>
.crash-node {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  background: #fff1f1;
  border: 1.5px solid #E24B4A;
  border-radius: 8px;
  padding: 0 12px;
  /* 红色光晕脉冲动画 */
  animation: crash-pulse 1.8s ease-in-out infinite;
}

.crash-node__icon {
  font-size: 14px;
  line-height: 1;
}

.crash-node__label {
  font-size: 13px;
  font-weight: 600;
  color: #A32D2D;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.crash-node__addr {
  font-size: 11px;
  color: #c0504d;
  font-family: monospace;
}

@keyframes crash-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(226, 75, 74, 0.35); }
  50%       { box-shadow: 0 0 0 6px rgba(226, 75, 74, 0); }
}
</style>
