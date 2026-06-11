<script lang="ts" setup>
import { Page } from '@vben/common-ui';
import type { VxeGridProps } from '#/adapter/vxe-table';
import { Button, Spin, Tabs, TabPane } from 'ant-design-vue';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { useVbenModal } from '@vben/common-ui';
import { getCrashReportApi, getCrashReportListApi, type CrashApi } from '#/api';
import { ref } from 'vue';
import { MdPreview } from 'md-editor-v3';
import CrashTimeline from '../../../components/CrashTimeline/index.vue'
import CallGraph from '../../../components/CallGraph/index.vue'
import 'md-editor-v3/lib/preview.css';

interface RowType extends CrashApi.ReportSimpleItem { }

const gridOptions: VxeGridProps<RowType> = {
  columns: [
    { fixed: 'left', title: '序号', type: 'seq', width: 60 },
    { field: 'id', title: 'ID', width: 100 },
    { field: 'client_id', title: '客户端 ID', width: 200 },
    { field: 'pid', title: 'DPDK 实例进程 PID', width: 200 },
    { field: 'process_time', title: '预处理时间(s)', width: 140 },
    { field: 'analyse_time', title: '分析时间(s)', width: 140 },
    { field: 'total_time', title: '总共时间(s)', width: 140 },
    { field: 'crash_time', title: '崩溃发生时间', width: 220 },
    { field: 'create_time', title: '报告生成时间', width: 220 },
    {
      field: 'action',
      fixed: 'right',
      title: '操作',
      width: 150,
      slots: { default: 'action' },
    },
  ],
  pagerConfig: {
    enabled: true,
    pageSize: 10,
    pageSizes: [10, 20, 50],
  },
  rowConfig: { isHover: true },
  proxyConfig: {
    ajax: {
      query: async ({ page }) => {
        const res = await getCrashReportListApi({
          page_index: page.currentPage,
          page_size: page.pageSize,
        });
        return { items: res.items, total: res.total };
      },
    },
  },
};

const [Grid] = useVbenVxeGrid({ gridOptions });

const [ScaleModal, scaleModalApi] = useVbenModal({
  animationType: 'scale',
  draggable: true,
  footer: false,
});

const report = ref<CrashApi.ReportResponse | null>(null)
const loading = ref(false)

async function fetchReport(client_id: string, pid: number, timestamp: number) {
  loading.value = true
  report.value = null
  try {
    report.value = await getCrashReportApi({ client_id, pid, timestamp })
  } finally {
    loading.value = false
  }
}

function openScaleModal(row: RowType) {
  fetchReport(row.client_id, row.pid, row.timestamp)
  scaleModalApi.open()
}
</script>

<template>
  <Page description="系统所有崩溃报告基础信息" title="崩溃报告列表">
    <Grid>
      <template #action="{ row }">
        <Button type="link" @click="openScaleModal(row)">查看报告</Button>
      </template>
    </Grid>

    <ScaleModal class="w-[85vw]" title="DPDK实例崩溃分析报告">

      <!-- 加载中 -->
      <div v-if="loading" class="report-loading">
        <Spin tip="分析报告加载中..." />
      </div>

      <!-- 空状态 -->
      <div v-else-if="!report" class="report-empty">
        暂无数据
      </div>

      <!-- 数据就绪：Tabs 分区展示 -->
      <Tabs v-else class="report-tabs">

        <!-- Tab 1：AI 分析报告 -->
        <TabPane key="report" tab="AI 分析报告">
          <div class="tab-content">
            <MdPreview
              :model-value="report.report"
              preview-theme="github"
            />
          </div>
        </TabPane>

        <!-- Tab 2：调用栈图谱 -->
        <TabPane key="graph" tab="调用栈图谱">
          <div class="tab-content">
            <CallGraph :spec="report.graph_spec" />
          </div>
        </TabPane>

        <!-- Tab 3：异常时序图 -->
        <TabPane key="timeline" tab="异常时序图">
          <div class="tab-content">
            <CrashTimeline :spec="report.timeline_spec" />
          </div>
        </TabPane>

      </Tabs>

    </ScaleModal>
  </Page>
</template>

<style scoped>
.report-loading,
.report-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 300px;
  color: #94a3b8;
  font-size: 14px;
}

.report-tabs {
  padding: 0 20px;
}

.tab-content {
  height: 65vh;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 12px 0;
}
</style>
