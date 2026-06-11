<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';
import { getLogApi, type LogApi } from '#/api';
import { onMounted, onUnmounted, ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

// 从 useEcharts 推断 EChartsOption 类型，避免直接依赖 echarts 包
type EChartsOption = Parameters<ReturnType<typeof useEcharts>['renderEcharts']>[0];

const route = useRoute();
const logData = ref<LogApi.LogData | null>(null);
const loading = ref(false);
const chartsInited = ref(false);

// ==================== Chart Refs ====================
const trafficBpsRef = ref<EchartsUIType>();
const trafficPpsRef = ref<EchartsUIType>();
const lcoreUsageRef = ref<EchartsUIType>();
const mempoolRef = ref<EchartsUIType>();
const errorsRef = ref<EchartsUIType>();
const queueDistRef = ref<EchartsUIType>();

const { renderEcharts: renderTrafficBps, getChartInstance: getTrafficBpsInstance } = useEcharts(trafficBpsRef);
const { renderEcharts: renderTrafficPps, getChartInstance: getTrafficPpsInstance } = useEcharts(trafficPpsRef);
const { renderEcharts: renderLcoreUsage, getChartInstance: getLcoreUsageInstance } = useEcharts(lcoreUsageRef);
const { renderEcharts: renderMempool, getChartInstance: getMempoolInstance } = useEcharts(mempoolRef);
const { renderEcharts: renderErrors, getChartInstance: getErrorsInstance } = useEcharts(errorsRef);
const { renderEcharts: renderQueueDist, getChartInstance: getQueueDistInstance } = useEcharts(queueDistRef);

// ==================== 轮询 ====================
let pollTimer: ReturnType<typeof setInterval> | null = null;
const POLL_INTERVAL = 5000;

// ==================== 计算属性 ====================
const mainPort = computed<(LogApi.PortItem & { id: string }) | null>(() => {
  if (!logData.value) return null;
  const entries = Object.entries(logData.value.summary_data.ports);
  if (entries.length === 0) return null;
  const [id, port] = entries[0]!;
  return { id, ...port };
});

const mempoolList = computed<LogApi.MempoolItem[]>(() => {
  if (!logData.value) return [];
  return Object.values(logData.value.summary_data.mempool);
});

const lcoreSummary = computed<LogApi.LcoreSummary | null>(() =>
  logData.value?.summary_data.lcore.__summary__ ?? null
);

const lcoreSummary5s = computed<LogApi.LcoreSummary | null>(() =>
  logData.value?.summary_data.lcore_5s.__summary__ ?? null
);

const processInfo = computed<LogApi.ProcessInfo | null>(() =>
  logData.value?.summary_data.process ?? null
);

// ==================== 工具函数 ====================
function formatBps(bps: number): string {
  if (bps === 0) return '0 bps';
  if (bps < 1_000) return `${bps.toFixed(2)} bps`;
  if (bps < 1_000_000) return `${(bps / 1_000).toFixed(2)} Kbps`;
  if (bps < 1_000_000_000) return `${(bps / 1_000_000).toFixed(2)} Mbps`;
  return `${(bps / 1_000_000_000).toFixed(2)} Gbps`;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

function formatPercent(ratio: number, decimals = 2): string {
  return `${(ratio * 100).toFixed(decimals)}%`;
}

function formatTime(ts: number): string {
  return new Date(ts * 1000).toLocaleTimeString('zh-CN', { hour12: false });
}

function formatDateTime(ts: number): string {
  return new Date(ts * 1000).toLocaleString('zh-CN', { hour12: false });
}

function getLinkStatusColor(status: string): string {
  if (status === 'UP') return '#52c41a';
  if (status === 'DOWN') return '#ff4d4f';
  return '#faad14';
}

function getUsageColor(ratio: number): string {
  if (ratio < 0.6) return '#52c41a';
  if (ratio < 0.85) return '#faad14';
  return '#ff4d4f';
}

// ==================== ECharts ====================
const COLORS = ['#1890ff', '#52c41a', '#fa8c16', '#f5222d', '#722ed1', '#13c2c2'];

function toChartData(data: LogApi.TimePoint<number>[]) {
  return data.map((p) => [p.timestamp * 1000, p.value]);
}

function buildLineOption(
  title: string,
  series: { name: string; data: LogApi.TimePoint<number>[]; color: string }[],
  yFormatter?: (val: number) => string,
  tipFormatter?: (val: number) => string
): EChartsOption {
  return {
    title: {
      text: title,
      textStyle: { fontSize: 13, fontWeight: 'bold', color: '#262626' },
      top: 10,
      left: 14,
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255,255,255,0.96)',
      borderColor: '#e8e8e8',
      borderWidth: 1,
      textStyle: { color: '#333', fontSize: 12 },
      formatter(params: any) {
        const time = formatTime(params[0].value[0] / 1000);
        const rows = (params as any[])
          .map(
            (p) =>
              `<div style="display:flex;align-items:center;gap:6px;margin-top:4px">
                <span style="width:8px;height:8px;border-radius:50%;background:${p.color};flex-shrink:0"></span>
                <span style="color:#666">${p.seriesName}</span>
                <span style="font-weight:600;margin-left:auto;padding-left:12px">
                  ${tipFormatter ? tipFormatter(p.value[1]) : p.value[1]}
                </span>
              </div>`
          )
          .join('');
        return `<div style="font-size:12px"><div style="color:#999;margin-bottom:2px">${time}</div>${rows}</div>`;
      },
    },
    legend: {
      bottom: 6,
      itemWidth: 14,
      itemHeight: 8,
      textStyle: { fontSize: 11, color: '#595959' },
    },
    grid: { top: 52, left: 64, right: 20, bottom: 40 },
    xAxis: {
      type: 'time',
      axisLine: { lineStyle: { color: '#e8e8e8' } },
      axisTick: { lineStyle: { color: '#e8e8e8' } },
      axisLabel: {
        fontSize: 10,
        color: '#8c8c8c',
        formatter: (val: number) => formatTime(val / 1000),
      },
      splitLine: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        fontSize: 10,
        color: '#8c8c8c',
        formatter: yFormatter ?? ((val: number) => String(val)),
      },
      splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } },
    },
    series: series.map((s) => ({
      name: s.name,
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 4,
      lineStyle: { width: 2, color: s.color },
      itemStyle: { color: s.color },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: s.color + '33' },
            { offset: 1, color: s.color + '05' },
          ],
        },
      },
      data: toChartData(s.data),
    })),
  };
}

// ==================== 渲染逻辑 ====================
function renderAllCharts() {
  if (!logData.value) return;
  const ts = logData.value.timeseries_data;

  if (!chartsInited.value) {
    // 首次：完整初始化
    renderTrafficBps(buildLineOption(
      '流量带宽 (bps)',
      [
        { name: 'RX bps', data: ts.traffic.rx_bps, color: COLORS[0]! },
        { name: 'TX bps', data: ts.traffic.tx_bps, color: COLORS[1]! },
      ],
      formatBps, formatBps
    ));
    renderTrafficPps(buildLineOption(
      '包速率 (pps)',
      [
        { name: 'RX pps', data: ts.traffic.rx_pps, color: COLORS[4]! },
        { name: 'TX pps', data: ts.traffic.tx_pps, color: COLORS[2]! },
      ],
      (v) => `${v} pps`, (v) => `${v} pps`
    ));
    renderLcoreUsage(buildLineOption(
      'lcore CPU 使用率',
      Object.entries(ts.lcore_usage).map(([name, data], i) => ({
        name, data, color: COLORS[i % COLORS.length]!,
      })),
      (v) => formatPercent(v), (v) => formatPercent(v)
    ));
    renderMempool(buildLineOption(
      'Mempool 使用率 (%)',
      Object.entries(ts.mempool).map(([name, data], i) => ({
        name, data, color: COLORS[i % COLORS.length]!,
      })),
      (v) => `${v.toFixed(1)}%`, (v) => `${v.toFixed(2)}%`
    ));
    renderErrors(buildLineOption(
      '错误统计',
      [
        { name: 'RX ierrors', data: ts.errors.rx_ierrors, color: COLORS[3]! },
        { name: 'RX nombuf', data: ts.errors.rx_nombuf, color: COLORS[2]! },
      ],
      (v) => String(v), (v) => String(v)
    ));
    renderQueueDist(buildLineOption(
      '队列分布',
      Object.entries(ts.queue_distribution).map(([name, data], i) => ({
        name, data, color: COLORS[i % COLORS.length]!,
      })),
      (v) => String(v), (v) => String(v)
    ));
    chartsInited.value = true;
  } else {
    // 后续轮询：只更新 series data
    getTrafficBpsInstance()?.setOption({
      series: [
        { data: toChartData(ts.traffic.rx_bps) },
        { data: toChartData(ts.traffic.tx_bps) },
      ],
    });
    getTrafficPpsInstance()?.setOption({
      series: [
        { data: toChartData(ts.traffic.rx_pps) },
        { data: toChartData(ts.traffic.tx_pps) },
      ],
    });
    getLcoreUsageInstance()?.setOption({
      series: Object.values(ts.lcore_usage).map((data) => ({
        data: toChartData(data),
      })),
    });
    getMempoolInstance()?.setOption({
      series: Object.values(ts.mempool).map((data) => ({
        data: toChartData(data),
      })),
    });
    getErrorsInstance()?.setOption({
      series: [
        { data: toChartData(ts.errors.rx_ierrors) },
        { data: toChartData(ts.errors.rx_nombuf) },
      ],
    });
    getQueueDistInstance()?.setOption({
      series: Object.values(ts.queue_distribution).map((data) => ({
        data: toChartData(data),
      })),
    });
  }
}

// ==================== 数据获取 + 轮询 ====================
async function fetchLog() {
  if (!logData.value) loading.value = true;
  try {
    const res = await getLogApi({
      client_id: route.params.client_id as string,
      pid: route.params.pid as string,
      seconds: 15,
    });
    logData.value = (res as any)?.data ?? res;
    renderAllCharts();
  } finally {
    loading.value = false;
  }
}

function startPolling() {
  pollTimer = setInterval(fetchLog, POLL_INTERVAL);
}

function stopPolling() {
  if (pollTimer !== null) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

onMounted(async () => {
  await fetchLog();
  startPolling();
});

onUnmounted(() => {
  stopPolling();
});
</script>



<template>
  <div class="monitor-page">
    <div v-if="loading" class="loading-wrap">
      <div class="spinner" />
      <p class="loading-text">数据加载中...</p>
    </div>

    <div v-else-if="!logData" class="empty-wrap">
      <span class="empty-icon">📭</span>
      <p>暂无数据</p>
    </div>

    <template v-else>
      <!-- 5个摘要卡片，内容与上一版完全相同 -->
      <div class="card-grid">
        <!-- 卡片1：端口状态 -->
        <div class="card">
          <div class="card-header">
            <span class="card-icon">🔌</span>
            <span class="card-title">端口状态</span>
            <span v-if="mainPort" class="card-tag"
              :style="{ color: getLinkStatusColor(mainPort.link.status), background: getLinkStatusColor(mainPort.link.status) + '18', borderColor: getLinkStatusColor(mainPort.link.status) + '60' }">
              {{ mainPort.link.status }}
            </span>
          </div>
          <div v-if="mainPort" class="card-body">
            <div class="metric-row">
              <span class="metric-label">双工模式</span>
              <span class="metric-value">{{ mainPort.link.duplex }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">RX 速率</span>
              <span class="metric-value" style="color:#1890ff">{{ formatBps(mainPort.rx.bps) }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">TX 速率</span>
              <span class="metric-value" style="color:#52c41a">{{ formatBps(mainPort.tx.bps) }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">RX pps</span>
              <span class="metric-value">{{ mainPort.rx.pps.toFixed(4) }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">平均包大小</span>
              <span class="metric-value">{{ mainPort.rx.avg_pkt_size }} B</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">RX 错误</span>
              <span class="metric-value" :style="{ color: mainPort.rx.ierrors_delta > 0 ? '#ff4d4f' : '#52c41a' }">
                {{ mainPort.rx.ierrors_delta }}
              </span>
            </div>
          </div>
        </div>

        <!-- 卡片2：内存池 -->
        <div class="card">
          <div class="card-header">
            <span class="card-icon">🧮</span>
            <span class="card-title">内存池 (Mempool)</span>
          </div>
          <div class="card-body">
            <template v-for="pool in mempoolList" :key="pool.name">
              <div class="pool-name">{{ pool.name }}</div>
              <div class="progress-wrap">
                <div class="progress-bar">
                  <div class="progress-fill"
                    :style="{ width: `${pool.free_ratio * 100}%`, background: getUsageColor(1 - pool.free_ratio) }" />
                </div>
                <span class="progress-text">空闲 {{ formatPercent(pool.free_ratio, 1) }}</span>
              </div>
              <div class="metric-row">
                <span class="metric-label">池大小</span>
                <span class="metric-value">{{ pool.size }} 个</span>
              </div>
              <div class="metric-row">
                <span class="metric-label">元素大小</span>
                <span class="metric-value">{{ formatBytes(pool.elt_size) }}</span>
              </div>
              <div class="metric-row">
                <span class="metric-label">缓存大小</span>
                <span class="metric-value">{{ pool.cache_size }}</span>
              </div>
              <div class="metric-row">
                <span class="metric-label">公共池数量</span>
                <span class="metric-value">{{ pool.common_pool_count }}</span>
              </div>
              <div class="metric-row">
                <span class="metric-label">缓存压力</span>
                <span class="metric-value" :style="{ color: getUsageColor(pool.cache_pressure) }">
                  {{ formatPercent(pool.cache_pressure) }}
                </span>
              </div>
            </template>
          </div>
        </div>

        <!-- 卡片3：lcore CPU -->
        <div class="card">
          <div class="card-header">
            <span class="card-icon">⚡</span>
            <span class="card-title">lcore CPU 状态</span>
          </div>
          <div class="card-body">
            <p class="section-label">实时统计</p>
            <div class="metric-row">
              <span class="metric-label">活跃 lcore</span>
              <span class="metric-value">{{ lcoreSummary?.active_lcore_count ?? '-' }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">平均使用率</span>
              <span class="metric-value">{{ lcoreSummary ? formatPercent(lcoreSummary.avg_usage_all_lcores) : '-'
              }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">最大使用率</span>
              <span class="metric-value"
                :style="{ color: lcoreSummary ? getUsageColor(lcoreSummary.max_usage_all_lcores) : undefined }">
                {{ lcoreSummary ? formatPercent(lcoreSummary.max_usage_all_lcores) : '-' }}
              </span>
            </div>
            <div class="metric-row">
              <span class="metric-label">最热 lcore</span>
              <span class="metric-value">{{ lcoreSummary?.hottest_lcore_id ?? '无' }}</span>
            </div>
            <div class="divider" />
            <p class="section-label">5s 统计</p>
            <div class="metric-row">
              <span class="metric-label">活跃 lcore</span>
              <span class="metric-value">{{ lcoreSummary5s?.active_lcore_count ?? '-' }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">平均使用率</span>
              <span class="metric-value">{{ lcoreSummary5s ? formatPercent(lcoreSummary5s.avg_usage_all_lcores) : '-'
              }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">最热 lcore</span>
              <span class="metric-value">{{ lcoreSummary5s?.hottest_lcore_id ?? '无' }}</span>
            </div>
          </div>
        </div>

        <!-- 卡片4：队列状态 -->
        <div class="card">
          <div class="card-header">
            <span class="card-icon">📊</span>
            <span class="card-title">队列状态</span>
          </div>
          <div v-if="mainPort" class="card-body">
            <div class="metric-row">
              <span class="metric-label">活跃队列数</span>
              <span class="metric-value" style="color:#1890ff">{{ mainPort.queue.active_queues }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">总包数</span>
              <span class="metric-value">{{ mainPort.queue.total_packets }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">最大队列包数</span>
              <span class="metric-value">{{ mainPort.queue.max_queue_packets }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">不均衡率</span>
              <span class="metric-value" :style="{ color: getUsageColor(mainPort.queue.imbalance_ratio) }">
                {{ formatPercent(mainPort.queue.imbalance_ratio) }}
              </span>
            </div>
            <div class="divider" />
            <p class="section-label">各队列接收包数</p>
            <div class="queue-list">
              <div v-for="(count, idx) in mainPort.queue.q_ipackets.slice(0, 8)" :key="idx" class="queue-item">
                <span class="queue-label">Q{{ idx }}</span>
                <div class="queue-bar-wrap">
                  <div class="queue-bar-fill"
                    :style="{ width: mainPort.queue.total_packets > 0 ? `${(count / mainPort.queue.total_packets) * 100}%` : '0%' }" />
                </div>
                <span class="queue-count">{{ count }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 卡片5：进程信息 -->
        <div class="card">
          <div class="card-header">
            <span class="card-icon">🖥️</span>
            <span class="card-title">进程信息</span>
            <span v-if="processInfo" class="card-tag"
              :style="{ color: processInfo.is_alive ? '#52c41a' : '#ff4d4f', background: processInfo.is_alive ? '#52c41a18' : '#ff4d4f18', borderColor: processInfo.is_alive ? '#52c41a60' : '#ff4d4f60' }">
              {{ processInfo.is_alive ? '运行中' : '已停止' }}
            </span>
          </div>
          <div v-if="processInfo" class="card-body">
            <div class="metric-row">
              <span class="metric-label">PID</span>
              <span class="metric-value" style="color:#1890ff;font-weight:600">{{ processInfo.pid }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">采样次数</span>
              <span class="metric-value">{{ processInfo.sample_count }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">统计类型</span>
              <span class="metric-value">{{ processInfo.type }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">窗口时长</span>
              <span class="metric-value">{{ processInfo.window_seconds.toFixed(2) }} s</span>
            </div>
            <div class="divider" />
            <div class="metric-row">
              <span class="metric-label">开始时间</span>
              <span class="metric-value" style="font-size:11px">{{ formatDateTime(processInfo.timestamp_start) }}</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">结束时间</span>
              <span class="metric-value" style="font-size:11px">{{ formatDateTime(processInfo.timestamp_end) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 折线图区域，用 EchartsUI 替换原来的 div -->
      <div class="chart-grid">
        <div class="chart-card">
          <EchartsUI ref="trafficBpsRef" class="chart-inner" />
        </div>
        <div class="chart-card">
          <EchartsUI ref="trafficPpsRef" class="chart-inner" />
        </div>
        <div class="chart-card">
          <EchartsUI ref="lcoreUsageRef" class="chart-inner" />
        </div>
        <div class="chart-card">
          <EchartsUI ref="mempoolRef" class="chart-inner" />
        </div>
        <div class="chart-card">
          <EchartsUI ref="errorsRef" class="chart-inner" />
        </div>
        <div class="chart-card">
          <EchartsUI ref="queueDistRef" class="chart-inner" />
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
/* ===== 页面 ===== */
.monitor-page {
  padding: 16px;
  min-height: 100vh;
  background: #f4f6f9;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  box-sizing: border-box;
}

/* ===== 加载 / 空状态 ===== */
.loading-wrap,
.empty-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 320px;
  gap: 14px;
  color: #8c8c8c;
  font-size: 14px;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #e8e8e8;
  border-top-color: #1890ff;
  border-radius: 50%;
  animation: spin 0.75s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.loading-text {
  margin: 0;
  color: #8c8c8c;
}

.empty-icon {
  font-size: 48px;
}

/* ===== 卡片网格 ===== */
.card-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
  margin-bottom: 14px;
}

@media (max-width: 1400px) {
  .card-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 900px) {
  .card-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 600px) {
  .card-grid {
    grid-template-columns: 1fr;
  }
}

/* ===== 卡片 ===== */
.card {
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: box-shadow 0.2s;
}

.card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 14px;
  border-bottom: 1px solid #f5f5f5;
  background: linear-gradient(to right, #fafafa, #f7f8fa);
}

.card-icon {
  font-size: 17px;
}

.card-title {
  font-size: 13px;
  font-weight: 600;
  color: #262626;
  flex: 1;
}

.card-tag {
  font-size: 11px;
  padding: 1px 8px;
  border-radius: 20px;
  border: 1px solid;
  font-weight: 500;
}

.card-body {
  padding: 12px 14px;
  flex: 1;
}

/* ===== 指标行 ===== */
.metric-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 5px 0;
  border-bottom: 1px solid #fafafa;
}

.metric-row:last-child {
  border-bottom: none;
}

.metric-label {
  font-size: 12px;
  color: #8c8c8c;
}

.metric-value {
  font-size: 13px;
  font-weight: 500;
  color: #262626;
}

.time-text {
  font-size: 11px;
  color: #595959;
}

/* ===== 分隔线 ===== */
.divider {
  height: 1px;
  background: #f0f0f0;
  margin: 8px 0;
}

/* ===== 小节标题 ===== */
.section-label {
  font-size: 11px;
  font-weight: 600;
  color: #1890ff;
  margin: 0 0 6px 0;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* ===== 内存池 ===== */
.pool-name {
  font-size: 12px;
  font-weight: 600;
  color: #434343;
  margin-bottom: 6px;
}

.progress-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.progress-bar {
  flex: 1;
  height: 6px;
  background: #f0f0f0;
  border-radius: 99px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 99px;
  transition: width 0.4s ease;
}

.progress-text {
  font-size: 11px;
  color: #8c8c8c;
  white-space: nowrap;
}

/* ===== 队列条形 ===== */
.queue-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 4px;
}

.queue-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.queue-label {
  font-size: 11px;
  color: #8c8c8c;
  width: 22px;
  flex-shrink: 0;
}

.queue-bar-wrap {
  flex: 1;
  height: 5px;
  background: #f0f0f0;
  border-radius: 99px;
  overflow: hidden;
}

.queue-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #1890ff, #69c0ff);
  border-radius: 99px;
  transition: width 0.4s ease;
  min-width: 2px;
}

.queue-count {
  font-size: 11px;
  color: #595959;
  width: 28px;
  text-align: right;
  flex-shrink: 0;
}

/* ===== 折线图网格 ===== */
.chart-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

@media (max-width: 1000px) {
  .chart-grid {
    grid-template-columns: 1fr;
  }
}

/* ===== 折线图卡片 ===== */
.chart-card {
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  transition: box-shadow 0.2s;
}

.chart-card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.chart-inner {
  width: 100%;
  height: 260px;
}
</style>
