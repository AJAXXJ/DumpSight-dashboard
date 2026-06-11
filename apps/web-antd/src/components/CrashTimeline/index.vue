<!-- src/components/CrashTimeline/index.vue -->
<template>
  <div class="timeline-wrap">
    <!-- 空状态 -->
    <div v-if="!hasData" class="timeline-empty">
      <div class="timeline-empty__icon">⏱️</div>
      <div class="timeline-empty__text">暂无线程事件数据</div>
    </div>

    <template v-else>
      <!-- 图例 -->
      <div class="timeline-legend">
        <span
          v-for="t in props.spec.threads"
          :key="t.tid"
          class="timeline-legend__item"
          :class="{ 'is-crash': t.is_crash_thread }"
        >
          <span
            class="timeline-legend__dot"
            :style="{ background: threadColorMap.get(t.tid) }"
          />
          {{ t.label }}
        </span>
        <!-- 信号 / 异常线程标签 -->
        <span v-if="signalInfo" class="timeline-legend__item is-signal">
          ⚡ {{ signalInfo.name }}
        </span>
        <span
          v-for="(lwps, role) in abnormalHintMap"
          :key="role"
          class="timeline-legend__item is-abnormal"
        >
          ⚠ {{ role }} ({{ lwps.length }})
        </span>
      </div>

      <!-- 主布局：左侧固定泳道标签 + 右侧可滚动 SVG -->
      <div class="timeline-grid">
        <!-- 左侧泳道标签 -->
        <div class="timeline-sidebar">
          <div class="timeline-sidebar__spacer" />
          <div
            v-for="lane in lanes"
            :key="lane.tid"
            class="timeline-sidebar__lane"
            :class="{
              'is-crash': lane.is_crash_thread,
              'is-dimmed': hasCrash && !lane.is_crash_thread,
            }"
          >
            <div class="timeline-sidebar__inner">
              <span class="timeline-sidebar__label">{{ lane.label }}</span>
              <span v-if="lane.is_crash_thread && signalInfo" class="timeline-sidebar__signal">
                {{ signalInfo.name }}
              </span>
              <span v-if="lane.is_crash_thread && abnormalThreads.length" class="timeline-sidebar__abnormal">
                {{ abnormalThreads.length }} 异常
              </span>
            </div>
          </div>
        </div>

        <!-- 可滚动 SVG 主体 -->
        <div ref="scrollRef" class="timeline-scroll">
          <svg
            :width="svgWidth"
            :height="svgHeight"
            :viewBox="`0 0 ${svgWidth} ${svgHeight}`"
          >
            <!-- 泳道背景斑马纹 -->
            <g class="lane-backgrounds">
              <rect
                v-for="lane in lanes"
                :key="`bg-${lane.tid}`"
                x="0"
                :y="lane.y - LANE_H / 2"
                :width="svgWidth"
                :height="LANE_H"
                :fill="laneBgFill(lane)"
                :opacity="laneBgOpacity(lane)"
              />
            </g>

            <!-- 泳道分隔线 -->
            <g class="lane-dividers">
              <line
                v-for="lane in lanes"
                :key="`div-${lane.tid}`"
                x1="0"
                :y1="lane.y + LANE_H / 2"
                :x2="svgWidth"
                :y2="lane.y + LANE_H / 2"
                stroke="#E2E8F0"
                stroke-width="1"
              />
            </g>

            <!-- 时间轴刻度虚线 -->
            <g class="tick-lines">
              <line
                v-for="ev in computedEvents"
                :key="`tick-${ev.order}`"
                :x1="ev.cx"
                :y1="PADDING_T - 8"
                :x2="ev.cx"
                :y2="svgHeight - PADDING_B"
                stroke="#CBD5E1"
                stroke-width="0.5"
                stroke-dasharray="4 4"
              />
            </g>

            <!-- 时间轴 order 标签 -->
            <g class="tick-labels">
              <rect
                v-for="ev in computedEvents"
                :key="`lbg-${ev.order}`"
                :x="ev.cx - 12"
                :y="PADDING_T - 30"
                width="24"
                height="16"
                rx="4"
                :fill="ev.is_crash ? '#E24B4A' : '#F1F5F9'"
              />
              <text
                v-for="ev in computedEvents"
                :key="`label-${ev.order}`"
                :x="ev.cx"
                :y="PADDING_T - 22"
                text-anchor="middle"
                dominant-baseline="central"
                font-size="10"
                :fill="ev.is_crash ? '#fff' : '#64748B'"
                font-weight="500"
              >
                #{{ ev.order }}
              </text>
            </g>

            <!-- 同线程相邻事件连线 -->
            <g class="connections">
              <line
                v-for="(conn, i) in connections"
                :key="`conn-${i}`"
                :x1="conn.x1"
                :y1="conn.y"
                :x2="conn.x2"
                :y2="conn.y"
                :stroke="conn.isCrash ? '#E24B4A' : '#CBD5E1'"
                :stroke-width="conn.isCrash ? 2 : 1.2"
                :stroke-dasharray="conn.isCrash ? '5 3' : 'none'"
                :opacity="conn.isCrash ? 1 : hasCrash ? 0.22 : 0.5"
                stroke-linecap="round"
              />
            </g>

            <!-- 崩溃竖线标注 -->
            <g v-if="crashEvent" class="crash-marker">
              <line
                :x1="crashEvent.cx"
                :y1="PADDING_T - 8"
                :x2="crashEvent.cx"
                :y2="svgHeight - PADDING_B"
                stroke="#E24B4A"
                stroke-width="2"
                stroke-dasharray="6 3"
                opacity="0.45"
              />
            </g>

            <!-- 事件节点 -->
            <g class="events" @mouseenter="onEventEnter($event)" @mouseleave="hideTooltip">
              <g
                v-for="ev in computedEvents"
                :key="`ev-${ev.order}`"
                class="event-node"
                :data-order="ev.order"
                :style="{
                  cursor: 'pointer',
                  opacity: hasCrash && !ev.is_crash ? 0.4 : 1,
                  transition: 'opacity 0.25s',
                }"
              >
                <!-- 节点光晕 -->
                <circle
                  v-if="!ev.is_crash"
                  :cx="ev.cx"
                  :cy="ev.cy"
                  r="12"
                  :fill="threadColorMap.get(ev.tid)"
                  opacity="0.12"
                />
                <polygon
                  v-if="ev.is_crash"
                  :points="ev.diamondGlow"
                  fill="#E24B4A"
                  opacity="0.12"
                />

                <!-- 节点主体 -->
                <polygon
                  v-if="ev.is_crash"
                  :points="ev.diamondBody"
                  fill="#E24B4A"
                  stroke="#fff"
                  stroke-width="2"
                />
                <circle
                  v-else
                  :cx="ev.cx"
                  :cy="ev.cy"
                  r="7"
                  :fill="threadColorMap.get(ev.tid)"
                  stroke="#fff"
                  stroke-width="2"
                />

                <!-- 标签背景 -->
                <rect
                  :x="ev.cx - ev.labelWidth / 2 - 4"
                  :y="ev.cy - 28"
                  :width="ev.labelWidth + 8"
                  height="16"
                  rx="3"
                  :fill="ev.is_crash ? '#FEECEC' : '#F8FAFC'"
                  stroke="none"
                  opacity="0.92"
                />

                <!-- 函数名标签 -->
                <text
                  :x="ev.cx"
                  :y="ev.cy - 20"
                  text-anchor="middle"
                  dominant-baseline="central"
                  font-size="11"
                  :fill="ev.is_crash ? '#C0392B' : '#334155'"
                  font-weight="600"
                >
                  {{ ev.func }}
                </text>
              </g>
            </g>
          </svg>
        </div>
      </div>
    </template>

    <!-- Tooltip -->
    <div
      v-if="tooltip.visible"
      class="tooltip"
      :style="{ left: tooltip.x + 'px', top: tooltip.y + 'px' }"
    >
      <div class="tooltip-title">{{ tooltip.ev?.func }}</div>
      <div class="tooltip-row"><span>线程</span><code>{{ tooltip.ev?.tid }}</code></div>
      <div class="tooltip-row"><span>地址</span><code>{{ tooltip.ev?.address || '(null)' }}</code></div>
      <div class="tooltip-row"><span>顺序</span><em>#{{ tooltip.ev?.order }}</em></div>
      <div v-if="tooltip.ev?.is_crash" class="tooltip-crash">⚡ 崩溃帧</div>

      <!-- 信号信息（仅崩溃帧） -->
      <template v-if="tooltip.ev?.is_crash && signalInfo">
        <div class="tooltip-section">
          <div class="tooltip-section__title">信号</div>
          <div class="tooltip-row">
            <span>名称</span><code class="is-signal">{{ signalInfo.name }}</code>
          </div>
          <div class="tooltip-row">
            <span>编码</span><em>{{ signalInfo.code }}</em>
          </div>
          <div class="tooltip-row tooltip-row--full">
            <span class="tooltip-desc">{{ signalInfo.description }}</span>
          </div>
        </div>
      </template>

      <!-- 关键寄存器（仅崩溃帧） -->
      <template v-if="tooltip.ev?.is_crash && keyRegisters.length">
        <div class="tooltip-section">
          <div class="tooltip-section__title">寄存器</div>
          <div v-for="reg in keyRegisters" :key="reg.name" class="tooltip-row">
            <span>{{ reg.name }}</span>
            <code :class="{ 'has-note': reg.note }">{{ reg.value }}</code>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { CrashApi } from '#/api'
import { computed, reactive, ref } from 'vue'

const props = defineProps<{
  spec: CrashApi.TimelineSpec
  crashSnapshot?: CrashApi.CrashSnapshot
}>()

const hasData = computed(() => props.spec.events?.length > 0)

// ── 布局常量 ───────────────────────────────────────────
const LANE_H       = 100
const PADDING_T    = 60
const PADDING_B    = 20
const PADDING_R    = 20
const EVENT_GAP    = 120
const THREAD_COLORS = ['#378ADD', '#1D9E75', '#8B5CF6', '#F59E0B', '#EC4899']

// ── 泳道 ───────────────────────────────────────────────
const lanes = computed(() =>
  props.spec.threads.map((t, i) => ({
    ...t,
    idx: i,
    y: PADDING_T + i * LANE_H + LANE_H / 2,
  })),
)

const laneYMap = computed(() => {
  const m = new Map<string, number>()
  lanes.value.forEach((l) => m.set(l.tid, l.y))
  return m
})

const threadColorMap = computed(() => {
  const m = new Map<string, string>()
  props.spec.threads.forEach((t, i) => m.set(t.tid, THREAD_COLORS[i % THREAD_COLORS.length]!))
  return m
})

const hasCrash = computed(() => props.spec.events.some((ev) => ev.is_crash))

// ── crash_snapshot 派生信息 ───────────────────────────────
const signalInfo = computed(() => props.crashSnapshot?.signal ?? null)
const keyRegisters = computed(() =>
  (props.crashSnapshot?.registers ?? []).filter(
    (r) => r.note || ['rip', 'rsp', 'rbp', 'rdi', 'rsi', 'rax', 'rdx'].includes(r.name),
  ),
)
const abnormalThreads = computed(() => props.crashSnapshot?.thread_context?.abnormal ?? [])

// 将 abnormal 线程按 role 映射到泳道标签（role → label hint）
const abnormalHintMap = computed(() => {
  const m = new Map<string, string[]>()
  for (const t of abnormalThreads.value) {
    const key = t.role || 'unknown'
    if (!m.has(key)) m.set(key, [])
    m.get(key)!.push(t.lwp)
  }
  return m
})

// ── SVG 尺寸 ───────────────────────────────────────────
const svgWidth  = computed(() => Math.max(400, props.spec.events.length * EVENT_GAP + PADDING_R))
const svgHeight = computed(() => PADDING_T + props.spec.threads.length * LANE_H + PADDING_B)

// ── 事件计算（预计算所有派生值） ─────────────────────────
const computedEvents = computed(() =>
  [...props.spec.events]
    .sort((a, b) => a.order - b.order)
    .map((ev) => {
      const cx = ev.order * EVENT_GAP + EVENT_GAP / 2 - EVENT_GAP
      const cy = laneYMap.value.get(ev.tid) ?? 0
      const labelWidth = ev.func.length * 6.5
      return {
        ...ev,
        cx,
        cy,
        labelWidth,
        diamondGlow: diamond(cx, cy, 14),
        diamondBody: diamond(cx, cy, 9),
      }
    }),
)

const crashEvent = computed(() => computedEvents.value.find((ev) => ev.is_crash))

// ── 连线 ───────────────────────────────────────────────
const connections = computed(() => {
  const lines: { x1: number; x2: number; y: number; isCrash: boolean }[] = []
  const byThread = new Map<string, typeof computedEvents.value>()

  computedEvents.value.forEach((ev) => {
    if (!byThread.has(ev.tid)) byThread.set(ev.tid, [])
    byThread.get(ev.tid)!.push(ev)
  })

  byThread.forEach((evs) => {
    for (let i = 0; i < evs.length - 1; i++) {
      const [a, b] = [evs[i]!, evs[i + 1]!]
      lines.push({ x1: a.cx + 7, x2: b.cx - 7, y: a.cy, isCrash: a.is_crash || b.is_crash })
    }
  })
  return lines
})

// ── 工具函数 ───────────────────────────────────────────
const diamond = (cx: number, cy: number, r: number) =>
  `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`

const laneBgFill = (lane: { idx: number; is_crash_thread: boolean }) => {
  if (lane.is_crash_thread) return '#FFF5F5'
  return lane.idx % 2 === 0 ? '#FAFBFC' : '#FFFFFF'
}

const laneBgOpacity = (lane: { is_crash_thread: boolean }) =>
  hasCrash.value && !lane.is_crash_thread ? 0.55 : 1

// ── 事件委托：hover tooltip ────────────────────────────
interface TooltipEv {
  func: string; tid: string; address: string; order: number; is_crash: boolean
}

const tooltip = reactive({ visible: false, x: 0, y: 0, ev: null as TooltipEv | null })
const scrollRef = ref<HTMLElement | null>(null)

function onEventEnter(e: MouseEvent) {
  const target = (e.target as Element).closest('.event-node') as HTMLElement | null
  if (!target) return
  const order = Number(target.dataset.order)
  const ev = computedEvents.value.find((x) => x.order === order)
  if (!ev) return
  showTooltip(e, ev)
}

function showTooltip(e: MouseEvent, ev: TooltipEv) {
  const pad = 14
  let x = e.clientX + pad
  let y = e.clientY + pad

  // 边界检测：避免溢出视口
  const tw = 220 // tooltip 预估最大宽度
  const th = 160 // tooltip 预估最大高度
  if (x + tw > window.innerWidth - pad)  x = e.clientX - tw - pad
  if (y + th > window.innerHeight - pad) y = e.clientY - th - pad
  if (x < pad) x = pad
  if (y < pad) y = pad

  Object.assign(tooltip, { visible: true, x, y, ev })
}

function hideTooltip() {
  tooltip.visible = false
  tooltip.ev = null
}
</script>

<style scoped>
/* ── 容器 ─────────────────────────────────────────── */
.timeline-wrap {
  position: relative;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px;
  box-sizing: border-box;
  width: 100%;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

/* ── 空状态 ───────────────────────────────────────── */
.timeline-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 60px 0;
  color: #94a3b8;
}
.timeline-empty__icon { font-size: 36px; }
.timeline-empty__text { font-size: 14px; }

/* ── 图例 ─────────────────────────────────────────── */
.timeline-legend {
  display: flex;
  gap: 14px;
  margin-bottom: 12px;
  font-size: 12px;
  flex-wrap: wrap;
}
.timeline-legend__item {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 2px 10px;
  border-radius: 4px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  color: #475569;
}
.timeline-legend__item.is-crash {
  background: #fff5f5;
  border-color: #fecaca;
  color: #b91c1c;
  font-weight: 600;
}
.timeline-legend__item.is-signal {
  background: #fef2f2;
  border-color: #fca5a5;
  color: #dc2626;
  font-weight: 700;
  gap: 2px;
}
.timeline-legend__item.is-abnormal {
  background: #fffbeb;
  border-color: #fde68a;
  color: #b45309;
  font-weight: 600;
  gap: 2px;
}
.timeline-legend__dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* ── 网格布局 ─────────────────────────────────────── */
.timeline-grid {
  display: flex;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: hidden;
}

/* ── 左侧泳道标签 ─────────────────────────────────── */
.timeline-sidebar {
  flex-shrink: 0;
  width: 120px;
  background: #f8fafc;
  border-right: 1px solid #e2e8f0;
  z-index: 2;
}
.timeline-sidebar__spacer {
  height: 60px; /* PADDING_T */
}
.timeline-sidebar__lane {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 12px;
  height: 100px;
  border-bottom: 1px solid #e2e8f0;
  transition: opacity 0.25s, background 0.25s;
}
.timeline-sidebar__lane:last-child {
  height: calc(100px + 20px); /* + PADDING_B */
}
.timeline-sidebar__lane.is-crash {
  background: #fff5f5;
  border-left: 4px solid #E24B4A;
}
.timeline-sidebar__lane.is-dimmed {
  opacity: 0.45;
}
.timeline-sidebar__inner {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  min-width: 0;
}
.timeline-sidebar__label {
  font-size: 12px;
  font-weight: 600;
  font-family: ui-monospace, monospace;
  color: #475569;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.timeline-sidebar__lane.is-crash .timeline-sidebar__label {
  color: #b91c1c;
}
.timeline-sidebar__signal {
  font-size: 10px;
  font-weight: 700;
  color: #dc2626;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 4px;
  padding: 1px 5px;
  white-space: nowrap;
}
.timeline-sidebar__abnormal {
  font-size: 10px;
  font-weight: 600;
  color: #b45309;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 4px;
  padding: 1px 5px;
  white-space: nowrap;
}

/* ── 可滚动区域 ───────────────────────────────────── */
.timeline-scroll {
  flex: 1;
  overflow-x: auto;
  overflow-y: hidden;
}

/* ── 节点 hover ───────────────────────────────────── */
.event-node:hover circle:not(:first-of-type),
.event-node:hover polygon:not(:first-of-type) {
  opacity: 0.8;
  filter: brightness(1.15);
}

/* ── Tooltip ──────────────────────────────────────── */
.tooltip {
  position: fixed;
  z-index: 999;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 12px;
  pointer-events: none;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
  min-width: 180px;
}

.tooltip-title {
  font-size: 13px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid #f1f5f9;
}

.tooltip-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  color: #334155;
  padding: 3px 0;
}

.tooltip-row span {
  color: #94a3b8;
  flex-shrink: 0;
}

.tooltip-row code {
  font-size: 11px;
  font-family: ui-monospace, monospace;
  background: #f1f5f9;
  padding: 1px 5px;
  border-radius: 4px;
  color: #334155;
}

.tooltip-row em {
  font-style: normal;
  font-weight: 600;
  color: #334155;
}

.tooltip-crash {
  margin-top: 8px;
  padding-top: 6px;
  border-top: 1px solid #fee2e2;
  color: #E24B4A;
  font-weight: 700;
  font-size: 12px;
}

.tooltip-section {
  margin-top: 8px;
  padding-top: 6px;
  border-top: 1px solid #f1f5f9;
}
.tooltip-section__title {
  font-size: 11px;
  font-weight: 700;
  color: #64748b;
  margin-bottom: 4px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.tooltip-row--full {
  justify-content: flex-start;
}
.tooltip-desc {
  font-size: 11px;
  color: #64748b;
  line-height: 1.4;
}
code.is-signal {
  background: #fef2f2;
  color: #dc2626;
  font-weight: 700;
}
code.has-note {
  border-color: #fde68a;
  background: #fffbeb;
}
.tooltip-row code.has-note {
  color: #b45309;
}
</style>
