<script lang="ts" setup>
import { nextTick, ref } from 'vue';
import { message, Modal } from 'ant-design-vue';
import { Upload, Button } from 'ant-design-vue';
import UploadOutlined from 'ant-design-vue';
import type { UploadFile } from 'ant-design-vue';
import { Page, useVbenForm, useVbenModal } from '@vben/common-ui';
import { getUploadUrlApi, pageKnowledgeApi, deleteKnowledgeApi, type KnowledgeApi } from '#/api/knowledge';
import type { VxeGridProps } from '#/adapter/vxe-table';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteCaseApi, getCaseApi, insertCaseApi, pageCaseApi, type CaseApi } from '#/api';



interface RowType extends CaseApi.CaseItem { }

const gridOptions: VxeGridProps<RowType> = {
  columns: [
    { fixed: 'left', title: '序号', type: 'seq' },
    { field: 'case_id', title: '案例 ID', width: 400 },
    { field: 'crash_type', title: '崩溃类型' },
    { field: 'signal_name', title: '崩溃信号' },
    { field: 'root_cause', title: '崩溃根因' },
    { field: 'create_time', title: '创建时间' },
    {
      field: 'action',
      fixed: 'right',
      title: '操作',
      width: 280,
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
        const res = await pageCaseApi({
          page_index: page.currentPage,
          page_size: page.pageSize,
        });
        return { items: res.items, total: res.total };
      },
    },
  },
};

// 解构出 gridApi 用于手动控制表格
const [Grid, gridApi] = useVbenVxeGrid({ gridOptions });

function uploadCaseForm() {
  scaleModalApi.open();
}

function deleteCase(row: RowType) {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除案例「${row.case_id}」吗？删除后不可恢复。`,
    okText: '确认删除',
    okType: 'danger',
    cancelText: '取消',
    onOk: async () => {
      try {
        await deleteCaseApi(row.id);
        message.success('删除成功');
        (await gridApi).reload();
      } catch (err: any) {
        message.error(`删除失败：${err.message}`);
      }
    },
  });
}

const [ScaleModal, scaleModalApi] = useVbenModal({
  animationType: 'scale',
  draggable: true,
  footer: false,
});



const [BaseForm, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  handleSubmit: onSubmit,
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      fieldName: 'crash_function',
      label: '崩溃函数',
      componentProps: {
        placeholder: '请输入崩溃函数',
      },
    },
    {
      component: 'Input',
      fieldName: 'crash_type',
      label: '崩溃类型',
      componentProps: {
        placeholder: '请输入崩溃类型',
      },
    },
    {
      component: 'Input',
      fieldName: 'signal_name',
      label: '信号名称',
      componentProps: {
        placeholder: '请输入信号名称',
      },
    },
    {
      component: 'Input',
      fieldName: 'description',
      label: '描述',
      componentProps: {
        placeholder: '请输入描述信息',
        rows: 3,
      },
    },
    {
      component: 'Input',
      fieldName: 'main_path',
      label: '主路径',
      componentProps: {
        placeholder: '请输入主路径',
        rows: 3,
      },
    },
    {
      component: 'Input',
      fieldName: 'root_cause',
      label: '根因分析',
      componentProps: {
        placeholder: '请输入根因分析',
        rows: 3,
      },
    },

    {
      component: 'Input',
      fieldName: 'dpdk_subsystems',
      label: 'DPDK 子系统',
      componentProps: {
        placeholder: '请输入DPDK 子系统',
        rows: 3,
      },
    },
    {
      component: 'Input',
      fieldName: 'missing_libs',
      label: '缺失库',
      componentProps: {
        placeholder: '请输入缺失库',
        rows: 3,
      },
    },
    {
      component: 'Input',
      fieldName: 'repair_steps',
      label: '修复步骤',
      componentProps: {
        placeholder: '请输入修复步骤',
        rows: 3,
      },
    },

    {
      component: 'Input',
      fieldName: 'anomaly_flags',
      label: '异常标记',
      componentProps: {
        placeholder: '请输入异常标记',
        rows: 3,
      },
    },

    {
      component: 'Input',
      fieldName: 'log_feature',
      label: '日志特征',
      componentProps: {
        placeholder: '请输入日志特征',
        rows: 2,
      },
    },
    {
      component: 'Input',
      fieldName: 'reference_feature',
      label: '参考特征',
      componentProps: {
        placeholder: '请输入参考特征',
        rows: 2,
      },
    },
  ],
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});


function normalizeToArray(val: any): string[] {
  if (!val) return [];

  if (Array.isArray(val)) return val;

  if (typeof val === 'string') {
    return val
      .split(/[,;\n]/) // 支持逗号/分号/换行
      .map(s => s.trim())
      .filter(Boolean);
  }

  return [];
}

async function onSubmit(values: Record<string, any>) {
  try {
    // formApi.setState({ loading: true });

    const payload = {
      crash_function: values.crash_function || '',
      crash_type: values.crash_type || '',
      signal_name: values.signal_name || '',
      description: values.description || '',
      main_path: values.main_path || '',
      root_cause: values.root_cause || '',

      dpdk_subsystems: normalizeToArray(values.dpdk_subsystems),
      missing_libs: normalizeToArray(values.missing_libs),
      repair_steps: normalizeToArray(values.repair_steps),
      anomaly_flags: normalizeToArray(values.anomaly_flags),

      log_feature: values.log_feature || null,
      reference_feature: values.reference_feature || null,
    };

    await insertCaseApi(payload);

    message.success('案例创建成功');

    scaleModalApi.close();

    const api = await gridApi;
    api.reload();

    formApi.resetForm();

  } catch (err: any) {
    message.error(err?.message || '提交失败');
  } finally {
    // formApi.setState({ loading: false });
  }
}


const [CaseDetailModal, caseDetailModalApi] = useVbenModal({
  animationType: 'scale',
  draggable: true,
  footer: false,
});

const currentCase = ref<CaseApi.CaseItem | null>(null);

async function checkCase(row: RowType) {
  currentCase.value = row;
  caseDetailModalApi.open();

  try {
    const res = await getCaseApi(row.id);
    currentCase.value = res;
  } catch (err: any) {
    message.error(`获取案例详情失败：${err.message}`);
  }
}

function safe(val: unknown): string {
  if (val === null || val === undefined) return '-';
  return String(val);
}

function safeJoin(val: unknown, sep = '、'): string {
  return Array.isArray(val) && val.length > 0 ? val.join(sep) : '-';
}

function safeArray(val: unknown): any[] {
  return Array.isArray(val) ? val : [];
}
</script>

<template>
  <Page description="DPDK-案例库管理" title="DPDK 案例库">
    <template #extra>
      <Button @click="uploadCaseForm">
        上传案例
      </Button>
    </template>

    <Grid>
      <template #action="{ row }">
        <Button type="link" @click="checkCase(row)">查看案例</Button>
        <Button type="link" danger @click="deleteCase(row)">删除案例</Button>
      </template>
    </Grid>


    <ScaleModal class="w-[85vw]" title="案例上传">
      <BaseForm />
    </ScaleModal>


    <CaseDetailModal class="w-[70vw]" title="案例详情">
      <template v-if="currentCase">
        <div class="space-y-6 p-4">

          <!-- 基本信息 -->
          <section>
            <h3 class="mb-2 text-lg font-bold">基本信息</h3>
            <div class="grid grid-cols-2 gap-3 text-sm">
              <div>案例ID：{{ safe(currentCase?.case_id) }}</div>
              <div>创建时间：{{ safe(currentCase?.create_time) }}</div>
              <div>更新时间：{{ safe(currentCase?.update_time) }}</div>
            </div>
          </section>

          <!-- 崩溃信息 -->
          <section>
            <h3 class="mb-2 text-lg font-bold">崩溃信息</h3>
            <div class="grid grid-cols-2 gap-3 text-sm">
              <div>函数：{{ safe(currentCase?.crash_function) }}</div>
              <div>类型：{{ safe(currentCase?.crash_type) }}</div>
              <div>信号：{{ safe(currentCase?.signal_name) }}</div>
              <div class="col-span-2">
                描述：{{ safe(currentCase?.description) }}
              </div>

              <div class="col-span-2">
                根因：{{ safe(currentCase?.root_cause) }}
              </div>
            </div>
          </section>

          <!-- 路径信息 -->
          <section>
            <h3 class="mb-2 text-lg font-bold">路径信息</h3>
            <div class="text-sm">
              主路径：{{ safe(currentCase?.main_path) }}
            </div>
          </section>

          <!-- DPDK / 依赖信息 -->
          <section>
            <h3 class="mb-2 text-lg font-bold">依赖与系统信息</h3>

            <div class="text-sm space-y-2">
              <div>
                DPDK 子系统：
                {{ safeJoin(currentCase?.dpdk_subsystems) }}
              </div>

              <div>
                缺失库：
                {{ safeJoin(currentCase?.missing_libs) }}
              </div>
            </div>
          </section>

          <!-- 修复信息 -->
          <section>
            <h3 class="mb-2 text-lg font-bold">修复信息</h3>

            <div class="text-sm space-y-2">

              <div>
                修复步骤：
                <div v-if="safeArray(currentCase?.repair_steps).length">
                  <ol class="list-decimal ml-5">
                    <li v-for="(step, idx) in safeArray(currentCase?.repair_steps)" :key="idx">
                      {{ safe(step) }}
                    </li>
                  </ol>
                </div>
                <span v-else>-</span>
              </div>

              <div>
                异常标记：
                {{ safeJoin(currentCase?.anomaly_flags) }}
              </div>

            </div>
          </section>

          <!-- 特征信息 -->
          <section>
            <h3 class="mb-2 text-lg font-bold">特征信息</h3>

            <div class="text-sm space-y-2">
              <div>
                日志特征：
                <div class="whitespace-pre-wrap">
                  {{ safe(currentCase?.log_feature) }}
                </div>
              </div>

              <div>
                参考特征：
                <div class="whitespace-pre-wrap">
                  {{ safe(currentCase?.reference_feature) }}
                </div>
              </div>
            </div>
          </section>

        </div>
      </template>
    </CaseDetailModal>
  </Page>
</template>
