<template>
  <div class="call-graph-wrap">
    <!-- 空状态 -->
    <div v-if="!hasData" class="call-graph-empty">
      <div class="call-graph-empty__icon">📊</div>
      <div class="call-graph-empty__text">暂无调用栈数据</div>
    </div>

    <template v-else>
      <!-- 图例 -->
      <div class="legend">
        <span class="legend-item legend-item--entry">入口帧</span>
        <span class="legend-item legend-item--normal">普通帧</span>
        <span class="legend-item legend-item--crash">崩溃帧</span>
        <span class="legend-item legend-item--path">崩溃链路</span>
      </div>

      <VueFlow
        ref="vueFlowRef"
        :nodes="nodes"
        :edges="edges"
        :node-types="nodeTypes"
        fit-view-on-init
        :min-zoom="0.3"
        :max-zoom="2"
        class="call-graph"
      >
        <Background variant="dots" :gap="20" :size="1" />
        <Controls />
      </VueFlow>

      <!-- 右侧详情抽屉 -->
      <Transition name="slide">
        <div v-if="selectedNode" class="detail-panel">
          <button class="detail-panel__close" @click="selectedNode = null">✕</button>
          <div class="detail-panel__title">{{ selectedNode.data.label }}</div>
          <table class="detail-table">
            <tr><td>地址</td><td><code>{{ selectedNode.data.address }}</code></td></tr>
            <tr><td>线程</td><td>{{ selectedNode.data.threadId }}</td></tr>
            <tr><td>深度</td><td>{{ selectedNode.data.depth }}</td></tr>
            <tr><td>类型</td><td>{{ selectedNode.data.type }}</td></tr>
            <tr>
              <td>崩溃链路</td>
              <td>
                <span v-if="selectedNode.data.isCrash" class="tag tag--crash">崩溃帧 ⚡</span>
                <span v-else-if="selectedNode.data.isOnCrashPath" class="tag tag--path">调用路径</span>
                <span v-else class="tag tag--normal">无关帧</span>
              </td>
            </tr>
          </table>
        </div>
      </Transition>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, markRaw } from 'vue'
import { VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import '@vue-flow/controls/dist/style.css'
import type { Component } from 'vue'
import NormalNode from './NormalNode.vue'
import CrashNode from './CrashNode.vue'
import type { CrashApi } from '#/api'
import type { NodeTypesObject } from '@vue-flow/core'
import { useGraphLayout } from './useGraphLayout'

const props = defineProps<{ spec: CrashApi.GraphSpec }>()

const hasData = computed(() => props.spec.nodes?.length > 0)

const nodeTypes: NodeTypesObject = {
  normalNode: markRaw(NormalNode) as Component,
  crashNode: markRaw(CrashNode) as Component,
}

const layoutResult = computed(() => useGraphLayout(props.spec))
const nodes = computed(() => layoutResult.value.nodes)
const edges = computed(() => layoutResult.value.edges)

// ── fitView on spec change ──────────────────────────────
const vueFlowRef = ref<InstanceType<typeof VueFlow> | null>(null)
watch(
  () => props.spec,
  () => {
    vueFlowRef.value?.fitView({ padding: 0.2, duration: 300 })
  },
  { deep: true },
)

// ── 节点点击 ────────────────────────────────────────────
const selectedNode = ref<any>(null)
const { onNodeClick } = useVueFlow()

onNodeClick(({ node }) => {
  selectedNode.value = node
})
</script>

<style scoped>
.call-graph-wrap {
  position: relative;
  width: 100%;
  height: 600px;
  display: flex;
  flex-direction: column;
}

.call-graph {
  flex: 1;
  border: 0.5px solid #e2e8f0;
  border-radius: 12px;
  background: #fafafa;
}

/* 空状态 */
.call-graph-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: #fafafa;
  border: 0.5px solid #e2e8f0;
  border-radius: 12px;
  color: #94a3b8;
}
.call-graph-empty__icon { font-size: 36px; }
.call-graph-empty__text { font-size: 14px; }

/* 图例 */
.legend {
  display: flex;
  gap: 12px;
  margin-bottom: 10px;
  font-size: 12px;
  flex-wrap: wrap;
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 4px;
}
.legend-item--entry  { background: #f0fdf4; border: 1px solid #6ee7b7; color: #065f46; }
.legend-item--normal { background: #eff6ff; border: 1px solid #93c5fd; color: #1e3a5f; }
.legend-item--crash  { background: #fff1f1; border: 1px solid #E24B4A; color: #A32D2D; }
.legend-item--path   { background: #fff7ed; border: 1px solid #fdba74; color: #9a3412; }

/* 详情面板 */
.detail-panel {
  position: absolute;
  right: 0;
  top: 40px;
  width: 240px;
  background: #fff;
  border: 0.5px solid #e2e8f0;
  border-radius: 10px;
  padding: 16px;
  box-shadow: 0 4px 16px rgba(0,0,0,.08);
  z-index: 10;
}
.detail-panel__close {
  position: absolute;
  top: 10px;
  right: 10px;
  background: none;
  border: none;
  cursor: pointer;
  color: #888;
  font-size: 14px;
}
.detail-panel__title {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 12px;
  color: #1a1a1a;
}
.detail-table {
  width: 100%;
  font-size: 12px;
  border-collapse: collapse;
}
.detail-table td {
  padding: 5px 0;
  vertical-align: top;
}
.detail-table td:first-child {
  color: #64748b;
  width: 60px;
}
.detail-table code {
  font-size: 11px;
  background: #f1f5f9;
  padding: 1px 4px;
  border-radius: 3px;
}

/* 标签 */
.tag {
  display: inline-block;
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 4px;
}
.tag--crash  { background: #fff1f1; color: #A32D2D; }
.tag--path   { background: #fff7ed; color: #9a3412; }
.tag--normal { background: #f1f5f9; color: #94a3b8; }

/* 详情面板滑入动画 */
.slide-enter-active, .slide-leave-active { transition: transform .2s ease, opacity .2s; }
.slide-enter-from, .slide-leave-to { transform: translateX(16px); opacity: 0; }
</style>
