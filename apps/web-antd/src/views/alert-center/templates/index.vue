<script lang="ts" setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  createTemplateApi,
  deleteTemplateApi,
  getTemplateFieldsApi,
  getTemplatesApi,
  updateTemplateApi,
  type AlertApi,
} from '#/api';

import {
  Button,
  Card,
  Drawer,
  Form,
  Input,
  Popconfirm,
  Select,
  Space,
  Switch,
  Tag,
  message,
} from 'ant-design-vue';
import type { FormInstance } from 'ant-design-vue';

type DrawerMode = 'create' | 'edit';

interface TemplateFormModel {
  name: string;
  description: string;
  alertTypes: string[];
  subjectTemplate: string;
  fieldOrder: string[];
  enabled: boolean;
}

interface SubjectVariableItem {
  description: string;
  key: 'alert_id' | 'client_id' | 'severity' | 'title' | 'description' | 'triggered_at';
  value: string;
}

const ALERT_TYPE_OPTIONS = [{ label: '回调告警', value: 'callback_event' }];

const SUBJECT_VARIABLE_OPTIONS: SubjectVariableItem[] = [
  { key: 'severity', value: '{{severity}}', description: '告警级别' },
  { key: 'title', value: '{{title}}', description: '告警标题' },
  { key: 'client_id', value: '{{client_id}}', description: '客户端 ID' },
  { key: 'triggered_at', value: '{{triggered_at}}', description: '触发时间' },
  { key: 'alert_id', value: '{{alert_id}}', description: '告警 ID' },
];

const FIELD_DISPLAY_PRIORITY: string[] = [
  'alert_id',
  'client_id',
  'severity',
  'title',
  'description',
  'triggered_at',
];

const DEFAULT_TEMPLATE_FIELDS: AlertApi.TemplateField[] = [
  {
    key: 'alert_id',
    label: '告警 ID',
    description: '本次回调告警的唯一 ID',
    sampleValue: 'b1d9c3b0-5f7a-4d89-8c2d-9c6e3f7f9a01',
    supportedAlertTypes: ['callback_event'],
    type: 'other',
  },
  {
    key: 'client_id',
    label: '客户端 ID',
    description: '触发告警的客户端标识',
    sampleValue: 'edge-node-03',
    supportedAlertTypes: ['callback_event'],
    type: 'other',
  },
  {
    key: 'severity',
    label: '告警级别',
    description: '告警严重程度，例如 critical、warning、info',
    sampleValue: 'critical',
    supportedAlertTypes: ['callback_event'],
    type: 'other',
  },
  {
    key: 'title',
    label: '告警标题',
    description: '回调告警标题',
    sampleValue: '[CRITICAL] DPDK 异常 — edge-node-03',
    supportedAlertTypes: ['callback_event'],
    type: 'other',
  },
  {
    key: 'description',
    label: '告警描述',
    description: '回调告警的详细描述',
    sampleValue:
      '检测到 MBUF 内存池严重不足，当前空闲率低于阈值，可能导致报文分配失败。',
    supportedAlertTypes: ['callback_event'],
    type: 'other',
  },
  {
    key: 'triggered_at',
    label: '触发时间',
    description: '告警触发时间',
    sampleValue: '2026-04-27 10:17:24',
    supportedAlertTypes: ['callback_event'],
    type: 'other',
  },
];

const drawerOpen = ref(false);
const drawerMode = ref<DrawerMode>('create');
const loading = ref(false);
const saving = ref(false);
const editingTemplateId = ref('');
const formRef = ref<FormInstance>();
const templateFields = ref<AlertApi.TemplateField[]>([...DEFAULT_TEMPLATE_FIELDS]);

const formModel = reactive<TemplateFormModel>({
  name: '',
  description: '',
  alertTypes: ['callback_event'],
  subjectTemplate: '',
  fieldOrder: [],
  enabled: true,
});

const formRules: Record<string, any[]> = {
  name: [{ required: true, message: '请输入模板名称', trigger: 'blur' }],
  alertTypes: [{ required: true, message: '请选择适用告警类型', trigger: 'change' }],
  subjectTemplate: [{ required: true, message: '请输入邮件主题模板', trigger: 'blur' }],
};

function sanitizeFieldOrder(fieldOrder: string[] = []) {
  const allowedKeys = new Set(DEFAULT_TEMPLATE_FIELDS.map((field) => field.key));
  return fieldOrder.filter((fieldKey) => allowedKeys.has(fieldKey));
}

function sanitizeTemplateFields(fields: AlertApi.TemplateField[] = []) {
  const allowedKeys = new Set(DEFAULT_TEMPLATE_FIELDS.map((field) => field.key));
  return fields.filter((field) => allowedKeys.has(field.key));
}

function sanitizeTemplateItem(row: AlertApi.NotificationTemplate): AlertApi.NotificationTemplate {
  return {
    ...row,
    alertTypes: ['callback_event'],
    fieldOrder: sanitizeFieldOrder(row.fieldOrder ?? []),
  };
}

const drawerTitle = computed(() => {
  return drawerMode.value === 'create' ? '新增回调告警通知模板' : '编辑回调告警通知模板';
});

const gridOptions: VxeGridProps<AlertApi.NotificationTemplate> = {
  columns: [
    { fixed: 'left', title: '序号', type: 'seq', width: 70 },
    { field: 'name', title: '模板名称', minWidth: 170 },
    { field: 'subjectTemplate', title: '主题模板', minWidth: 260 },
    {
      field: 'alertTypes',
      title: '适用告警类型',
      minWidth: 160,
      className: 'wrap-cell',
      showOverflow: false,
      slots: { default: 'alertTypes' },
    },
    {
      field: 'fieldOrder',
      title: '内容字段',
      minWidth: 320,
      className: 'wrap-cell',
      showOverflow: false,
      slots: { default: 'fieldOrder' },
    },
    { field: 'updatedAt', title: '更新时间', minWidth: 180 },
    { field: 'enabled', title: '状态', width: 100, slots: { default: 'enabled' } },
    { field: 'action', fixed: 'right', title: '操作', width: 180, slots: { default: 'action' } },
  ],
  rowConfig: { isHover: true },
  proxyConfig: {
    ajax: {
      query: async () => {
        const items = (await getTemplatesApi())
          .filter((item) => item.alertTypes?.includes('callback_event'))
          .map((item) => sanitizeTemplateItem(item));

        return { items, total: items.length };
      },
    },
  },
};

const [Grid, gridApi] = useVbenVxeGrid({ gridOptions });

const fieldMap = computed(() => {
  return new Map(templateFields.value.map((field) => [field.key, field]));
});

const visibleFields = computed(() => {
  return sanitizeTemplateFields(templateFields.value);
});

const selectableFields = computed(() => {
  const sorted = [...visibleFields.value];

  sorted.sort((a, b) => {
    const aIndex = FIELD_DISPLAY_PRIORITY.indexOf(a.key);
    const bIndex = FIELD_DISPLAY_PRIORITY.indexOf(b.key);
    const aRank = aIndex === -1 ? Number.MAX_SAFE_INTEGER : aIndex;
    const bRank = bIndex === -1 ? Number.MAX_SAFE_INTEGER : bIndex;

    if (aRank !== bRank) {
      return aRank - bRank;
    }

    return a.label.localeCompare(b.label, 'zh-CN');
  });

  return sorted;
});

const previewContext = computed(() => {
  return {
    alert_id: 'b1d9c3b0-5f7a-4d89-8c2d-9c6e3f7f9a01',
    client_id: 'edge-node-03',
    severity: 'critical',
    title: '[CRITICAL] DPDK 异常 — edge-node-03',
    description: '检测到 MBUF 内存池严重不足，当前空闲率低于阈值，可能导致报文分配失败。',
    triggered_at: new Date().toLocaleString('zh-CN', { hour12: false }),
  };
});

const previewSubject = computed(() => {
  const template = formModel.subjectTemplate || '【{{severity}}】{{title}}';
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_raw, key) => {
    const typedKey = key as keyof typeof previewContext.value;
    return previewContext.value[typedKey] ?? `{{${key}}}`;
  });
});

const previewSections = computed(() => {
  return formModel.fieldOrder.map((fieldKey) => {
    const field = fieldMap.value.get(fieldKey);
    return {
      content: resolvePreviewContent(fieldKey),
      description: field?.description || '暂无字段说明',
      key: fieldKey,
      label: field?.label || fieldKey,
      sampleValue: field?.sampleValue || `{{${fieldKey}}}`,
    };
  });
});

const previewMailBody = computed(() => {
  const lines = [
    `告警类型：回调告警`,
    `客户端 ID：${previewContext.value.client_id}`,
    `触发时间：${previewContext.value.triggered_at}`,
    '',
  ];

  if (previewSections.value.length === 0) {
    lines.push('（请选择邮件内容）');
    return lines.join('\n');
  }

  previewSections.value.forEach((section) => {
    lines.push(`【${section.label}】`);
    lines.push(section.content);
    lines.push('');
  });

  return lines.join('\n').trimEnd();
});

function resolvePreviewContent(fieldKey: string) {
  const sampleMap: Record<string, string> = {
    alert_id: previewContext.value.alert_id,
    client_id: previewContext.value.client_id,
    severity: previewContext.value.severity,
    title: previewContext.value.title,
    description: previewContext.value.description,
    triggered_at: previewContext.value.triggered_at,
  };

  if (sampleMap[fieldKey]) {
    return sampleMap[fieldKey];
  }

  const field = fieldMap.value.get(fieldKey);
  return field?.sampleValue || `{{${fieldKey}}}`;
}

function formatAlertType(type: string) {
  return ALERT_TYPE_OPTIONS.find((item) => item.value === type)?.label ?? type;
}

function appendSubjectVariable(variable: string) {
  const nextValue = formModel.subjectTemplate.trim();
  formModel.subjectTemplate = nextValue ? `${nextValue} ${variable}` : variable;
}

function isFieldSelected(fieldKey: string) {
  return formModel.fieldOrder.includes(fieldKey);
}

function toggleFieldSelection(fieldKey: string) {
  if (isFieldSelected(fieldKey)) {
    removeField(fieldKey);
    return;
  }

  formModel.fieldOrder = [...formModel.fieldOrder, fieldKey];
}

function clearAllFields() {
  formModel.fieldOrder = [];
}

function moveField(fieldKey: string, direction: 'down' | 'up') {
  const currentIndex = formModel.fieldOrder.findIndex((item) => item === fieldKey);
  if (currentIndex === -1) {
    return;
  }

  const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
  if (targetIndex < 0 || targetIndex >= formModel.fieldOrder.length) {
    return;
  }

  const nextOrder = [...formModel.fieldOrder];
  const [current] = nextOrder.splice(currentIndex, 1);

  if (!current) {
    return;
  }

  nextOrder.splice(targetIndex, 0, current);
  formModel.fieldOrder = nextOrder;
}

function removeField(fieldKey: string) {
  formModel.fieldOrder = formModel.fieldOrder.filter((item) => item !== fieldKey);
}

function getFieldLabel(fieldKey: string) {
  return fieldMap.value.get(fieldKey)?.label ?? fieldKey;
}

function resetForm() {
  formModel.name = '';
  formModel.description = '';
  formModel.alertTypes = ['callback_event'];
  formModel.subjectTemplate = '【{{severity}}】{{title}}';
  formModel.fieldOrder = ['alert_id', 'client_id', 'severity', 'title', 'description', 'triggered_at'];
  formModel.enabled = true;
  editingTemplateId.value = '';
}

function openCreateDrawer() {
  drawerMode.value = 'create';
  resetForm();
  drawerOpen.value = true;
}

function openEditDrawer(row: AlertApi.NotificationTemplate) {
  const sanitizedRow = sanitizeTemplateItem(row);

  drawerMode.value = 'edit';
  editingTemplateId.value = sanitizedRow.id;
  formModel.name = sanitizedRow.name;
  formModel.description = sanitizedRow.description ?? '';
  formModel.alertTypes = ['callback_event'];
  formModel.subjectTemplate = sanitizedRow.subjectTemplate || '【{{severity}}】{{title}}';
  formModel.fieldOrder = sanitizeFieldOrder(sanitizedRow.fieldOrder ?? []);
  formModel.enabled = sanitizedRow.enabled;
  drawerOpen.value = true;
}

function closeDrawer() {
  drawerOpen.value = false;
  formRef.value?.clearValidate();
}

async function handleSave() {
  try {
    await formRef.value?.validate();

    if (formModel.fieldOrder.length === 0) {
      message.warning('请至少选择一个邮件内容');
      return;
    }

    const payload: AlertApi.NotificationTemplatePayload = {
      name: formModel.name,
      description: formModel.description,
      alertTypes: ['callback_event'],
      subjectTemplate: formModel.subjectTemplate,
      fieldOrder: sanitizeFieldOrder(formModel.fieldOrder),
      enabled: formModel.enabled,
    };

    saving.value = true;

    if (drawerMode.value === 'create') {
      await createTemplateApi(payload);
      message.success('模板创建成功');
    } else {
      await updateTemplateApi(editingTemplateId.value, payload);
      message.success('模板更新成功');
    }

    closeDrawer();
    await gridApi.reload();
  } finally {
    saving.value = false;
  }
}

async function handleDelete(id: string) {
  await deleteTemplateApi(id);
  message.success('模板已删除');
  await gridApi.reload();
}

async function fetchTemplateFields() {
  try {
    loading.value = true;
    const fields = await getTemplateFieldsApi();
    const sanitizedFields = sanitizeTemplateFields(fields);

    if (sanitizedFields.length > 0) {
      templateFields.value = sanitizedFields;
      return;
    }

    templateFields.value = sanitizeTemplateFields([...DEFAULT_TEMPLATE_FIELDS]);
  } catch {
    templateFields.value = sanitizeTemplateFields([...DEFAULT_TEMPLATE_FIELDS]);
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  await fetchTemplateFields();
  await gridApi.reload();
});
</script>

<template>
  <Page title="通知模板" description="当前仅支持回调告警模板管理">
    <div class="mb-4 flex justify-end">
      <Space>
        <Button :loading="loading" @click="fetchTemplateFields">刷新字段列表</Button>
        <Button type="primary" @click="openCreateDrawer">新增模板</Button>
      </Space>
    </div>

    <Grid>
      <template #alertTypes="{ row }">
        <div class="grid-tags-wrap">
          <Tag v-for="type in row.alertTypes" :key="type">{{ formatAlertType(type) }}</Tag>
        </div>
      </template>

      <template #fieldOrder="{ row }">
        <div class="grid-tags-wrap">
          <Tag v-for="fieldKey in row.fieldOrder" :key="fieldKey">
            {{ fieldMap.get(fieldKey)?.label ?? fieldKey }}
          </Tag>
        </div>
      </template>

      <template #enabled="{ row }">
        <Tag :color="row.enabled ? 'success' : 'default'">
          {{ row.enabled ? '启用' : '停用' }}
        </Tag>
      </template>

      <template #action="{ row }">
        <Space>
          <Button type="link" @click="openEditDrawer(row)">编辑</Button>
          <Popconfirm
            title="确认删除该模板吗？"
            ok-text="删除"
            cancel-text="取消"
            @confirm="handleDelete(row.id)"
          >
            <Button danger type="link">删除</Button>
          </Popconfirm>
        </Space>
      </template>
    </Grid>

    <Drawer
      v-model:open="drawerOpen"
      :title="drawerTitle"
      :width="1120"
      destroy-on-close
    >
      <div class="mail-builder">
        <div class="mail-builder__left">
          <Form ref="formRef" :model="formModel" :rules="formRules" layout="vertical">
            <Card class="builder-card" title="编辑">
              <Form.Item label="模板名称" name="name">
                <Input v-model:value="formModel.name" placeholder="请输入模板名称" />
              </Form.Item>

              <Form.Item label="适用告警类型" name="alertTypes">
                <Select
                  v-model:value="formModel.alertTypes"
                  :disabled="true"
                  :options="ALERT_TYPE_OPTIONS"
                  mode="multiple"
                  placeholder="回调告警"
                />
              </Form.Item>

              <Form.Item label="邮件主题模板" name="subjectTemplate" class="mb-2">
                <Input
                  v-model:value="formModel.subjectTemplate"
                  placeholder="请输入主题模板（支持变量）"
                />
              </Form.Item>

              <div class="subject-variables">
                <div class="subject-variables__title">可用变量（点击插入）</div>
                <Space :size="6" wrap>
                  <Tag
                    v-for="item in SUBJECT_VARIABLE_OPTIONS"
                    :key="item.key"
                    class="subject-variable-tag"
                    @click="appendSubjectVariable(item.value)"
                  >
                    {{ item.value }} · {{ item.description }}
                  </Tag>
                </Space>
              </div>

              <div class="mail-section-title">内容选择</div>
              <div class="pick-list">
                <div v-if="selectableFields.length === 0" class="empty-tip">暂无可用字段</div>

                <div v-for="field in selectableFields" v-else :key="field.key" class="pick-item">
                  <div class="pick-item__main">
                    <div class="pick-item__title">{{ field.label }}</div>
                    <div class="pick-item__desc">{{ field.description || '暂无说明' }}</div>
                  </div>
                  <Button
                    size="small"
                    :type="isFieldSelected(field.key) ? 'primary' : 'default'"
                    @click="toggleFieldSelection(field.key)"
                  >
                    {{ isFieldSelected(field.key) ? '已选择' : '选择' }}
                  </Button>
                </div>
              </div>

              <div class="mail-section-title mt-4">内容顺序</div>
              <div class="order-toolbar">
                <div class="order-toolbar__tip">按邮件展示顺序排列</div>
                <Button size="small" @click="clearAllFields">清除</Button>
              </div>

              <div v-if="formModel.fieldOrder.length === 0" class="empty-tip">请先选择邮件内容</div>

              <div v-for="(fieldKey, index) in formModel.fieldOrder" v-else :key="fieldKey" class="order-item">
                <div class="order-item__title">{{ index + 1 }}. {{ getFieldLabel(fieldKey) }}</div>
                <Space>
                  <Button size="small" @click="moveField(fieldKey, 'up')">↑</Button>
                  <Button size="small" @click="moveField(fieldKey, 'down')">↓</Button>
                  <Button danger size="small" @click="removeField(fieldKey)">移除</Button>
                </Space>
              </div>

              <Form.Item label="是否启用" name="enabled" class="mt-4 mb-0">
                <Switch v-model:checked="formModel.enabled" />
              </Form.Item>
            </Card>
          </Form>
        </div>

        <div class="mail-builder__right">
          <Card class="preview-card" title="预览">
            <div class="mail-paper">
              <div class="mail-paper__subject">{{ previewSubject }}</div>
              <pre class="mail-paper__content">{{ previewMailBody }}</pre>
            </div>
          </Card>
        </div>
      </div>

      <template #footer>
        <div class="drawer-footer">
          <Space>
            <Button @click="closeDrawer">取消</Button>
            <Button type="primary" :loading="saving" @click="handleSave">保存模板</Button>
          </Space>
        </div>
      </template>
    </Drawer>
  </Page>
</template>

<style scoped>
.drawer-footer {
  display: flex;
  justify-content: flex-end;
}

.mail-builder {
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1.3fr) minmax(340px, 1fr);
}

.mail-builder__left {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mail-builder__right {
  position: sticky;
  top: 0;
}

.builder-card,
.preview-card {
  background: var(--ant-color-bg-container);
  border: 1px solid var(--ant-color-border-secondary, rgba(148, 163, 184, 0.28));
  border-radius: 10px;
}

.builder-card :deep(.ant-card-head-title),
.preview-card :deep(.ant-card-head-title) {
  color: var(--ant-color-text);
  font-size: 16px;
  font-weight: 600;
}

.grid-tags-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  max-width: 100%;
}

.grid-tags-wrap :deep(.ant-tag) {
  margin-inline-end: 0;
}

.subject-variables {
  border-top: 1px dashed var(--ant-color-border-secondary, rgb(226 232 240));
  padding-top: 10px;
}

.subject-variables__title {
  color: var(--ant-color-text-secondary);
  font-size: 13px;
  margin-bottom: 8px;
}

.subject-variable-tag {
  background: var(--ant-color-bg-container, transparent);
  border-color: var(--ant-color-border, rgba(148, 163, 184, 0.35));
  color: var(--ant-color-text-secondary, inherit);
  cursor: pointer;
  user-select: none;
}

.mail-section-title {
  color: var(--ant-color-text);
  font-size: 14px;
  font-weight: 600;
  margin: 14px 0 8px;
}

.pick-list {
  border: 1px solid var(--ant-color-border-secondary, rgb(226 232 240));
  border-radius: 10px;
  padding: 6px 10px;
}

.pick-item {
  align-items: flex-start;
  border-top: 1px dashed var(--ant-color-border-secondary, rgb(226 232 240));
  display: flex;
  gap: 10px;
  justify-content: space-between;
  padding: 10px 0;
}

.pick-item:first-child {
  border-top: 0;
  padding-top: 0;
}

.pick-item__main {
  flex: 1;
}

.pick-item__title {
  color: var(--ant-color-text);
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 2px;
}

.pick-item__desc {
  color: var(--ant-color-text-secondary);
  font-size: 13px;
}

.order-toolbar {
  align-items: center;
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.order-toolbar__tip {
  color: var(--ant-color-text-secondary);
  font-size: 13px;
}

.order-item {
  align-items: center;
  background: var(--ant-color-fill-tertiary, rgba(148, 163, 184, 0.08));
  border: 1px solid var(--ant-color-border-secondary, rgba(148, 163, 184, 0.24));
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  padding: 8px 10px;
}

.order-item__title {
  color: var(--ant-color-text);
  font-size: 14px;
  font-weight: 600;
}

.mail-paper {
  background: var(--ant-color-bg-elevated, var(--ant-color-bg-container));
  border: 1px solid var(--ant-color-border-secondary, rgb(226 232 240));
  border-radius: 12px;
  min-height: 500px;
  padding: 18px;
}

.mail-paper__subject {
  color: var(--ant-color-text);
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 14px;
}

.mail-paper__content {
  background: var(--ant-color-bg-container);
  border: 1px dashed var(--ant-color-border-secondary, rgb(226 232 240));
  border-radius: 8px;
  color: var(--ant-color-text);
  font-size: 13px;
  line-height: 1.75;
  margin: 0;
  min-height: 360px;
  padding: 12px;
  white-space: pre-wrap;
  word-break: break-word;
}

.empty-tip {
  color: var(--ant-color-text-secondary);
  font-size: 13px;
}

:deep(.ant-drawer-header),
:deep(.ant-drawer-body) {
  background: var(--ant-color-bg-layout);
}

:deep(.ant-drawer-title) {
  color: var(--ant-color-text);
}

:deep(.ant-form-item-label > label) {
  color: var(--ant-color-text);
  font-size: 14px;
}

:deep(.wrap-cell .vxe-cell) {
  line-height: 1.6;
  overflow: visible;
  text-overflow: unset;
  white-space: normal;
}

:deep(.vxe-body--row) {
  height: auto !important;
}

:deep(.vxe-body--column) {
  padding-block: 8px;
}

:deep(.ant-input),
:deep(.ant-input-affix-wrapper),
:deep(.ant-input-number),
:deep(.ant-input-number .ant-input-number-input),
:deep(.ant-input-number-input),
:deep(.ant-select .ant-select-selector),
:deep(textarea.ant-input) {
  background: var(--ant-color-bg-container, transparent) !important;
  border-color: var(--ant-color-border, rgba(148, 163, 184, 0.35));
  color: var(--ant-color-text, inherit);
}

@media (max-width: 1200px) {
  .mail-builder {
    grid-template-columns: minmax(0, 1fr);
  }

  .mail-builder__right {
    position: static;
  }
}
</style>
