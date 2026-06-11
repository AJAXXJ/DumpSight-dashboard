<template>
  <div
    class="normal-node"
    :class="[`normal-node--${data.type}`, { 'normal-node--crash-path': data.isOnCrashPath }]"
  >
    <Handle type="target" :position="Position.Top" />

    <div class="normal-node__label">{{ data.label }}</div>
    <div class="normal-node__addr">{{ data.address }}</div>

    <span class="normal-node__thread">{{ data.threadId }}</span>

    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>

<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'

defineProps<{
  data: {
    label: string
    address: string
    depth: number
    threadId: string
    type: string
    isCrash: boolean
    isOnCrashPath: boolean
  }
}>()
</script>

<style scoped>
.normal-node {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  background: #eff6ff;
  border: 1px solid #93c5fd;
  border-radius: 8px;
  padding: 0 12px;
  font-family: var(--font-sans, sans-serif);
  transition: opacity 0.25s, border-color 0.25s;
}

/* entry 节点（入口帧）样式区分 */
.normal-node--entry {
  background: #f0fdf4;
  border-color: #6ee7b7;
  border-radius: 28px;
}

/* 崩溃路径上的节点：左边框高亮 */
.normal-node--crash-path {
  border-left: 3px solid #E24B4A;
  background: #fff7ed;
  border-color: #fdba74;
}

.normal-node__label {
  font-size: 13px;
  font-weight: 500;
  color: #1e3a5f;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.normal-node__addr {
  font-size: 11px;
  color: #64748b;
  font-family: monospace;
}

.normal-node__thread {
  position: absolute;
  top: -9px;
  right: 6px;
  font-size: 10px;
  background: #dbeafe;
  color: #1d4ed8;
  padding: 1px 5px;
  border-radius: 4px;
}
</style>
