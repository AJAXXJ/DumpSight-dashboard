<script lang="ts" setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Tooltip } from 'ant-design-vue';

import type { VxeGridProps } from '#/adapter/vxe-table';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  createRuleApi,
  deleteRuleApi,
  getRulesApi,
  getTemplatesApi,
  updateRuleApi,
  type AlertApi,
} from '#/api';

import {
  Button,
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

interface RuleFormModel {
  name: string;
  type: string;
  severity: AlertApi.RuleSeverity;
  emails: string[];
  templateId: string;
  enabled: boolean;
}

interface AlertTypeOption {
  description: string;
  label: string;
  value: string;
}

const CALLBACK_TYPE = 'callback_event';
const CRASH_TYPE = 'crash_event';

const CRASH_FIXED_TEMPLATE_ID = 'crash-default-template';
const CRASH_FIXED_TEMPLATE_NAME = '崩溃告警默认模板';
const CRASH_FIXED_TEMPLATE_DESC = '崩溃告警使用系统内置固定邮件模板，不支持修改。';

const TYPE_OPTIONS: AlertTypeOption[] = [
  {
    description: '用于进程崩溃或 Core Dump 事件，系统自动触发。',
    label: '崩溃告警',
    value: CRASH_TYPE,
  },
  {
    description: '用于业务事件触发后的回调通知场景。',
    label: '回调告警',
    value: CALLBACK_TYPE,
  },
];

const CREATE_TYPE_OPTIONS = TYPE_OPTIONS.filter((item) => item.value !== CRASH_TYPE);

const DEFAULT_TYPE_META: AlertTypeOption = {
  description: '用于业务事件触发后的回调通知场景。',
  label: '回调告警',
  value: CALLBACK_TYPE,
};

const SEVERITY_OPTIONS: Array<{
  color: string;
  label: string;
  value: AlertApi.RuleSeverity;
}> = [
  { color: 'error', label: '严重P1', value: 'critical' },
  { color: 'warning', label: '警告P2', value: 'warning' },
  { color: 'default', label: '提示P3', value: 'info' },
];

const DEFAULT_SEVERITY_META = {
  color: 'default',
  label: '提示P3',
  value: 'info' as AlertApi.RuleSeverity,
};

const EMAIL_PATTERN =
  /^[A-Za-z0-9.!#$%&'*+\/=\?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;

const drawerOpen = ref(false);
const drawerMode = ref<DrawerMode>('create');
const saving = ref(false);
const editingRuleId = ref('');
const formRef = ref<FormInstance>();
const templates = ref<AlertApi.NotificationTemplate[]>([]);

const router = useRouter();

const formModel = reactive<RuleFormModel>({
  name: '',
  type: CALLBACK_TYPE,
  severity: 'critical',
  emails: [],
  templateId: '',
  enabled: true,
});

const formRules: Record<string, any[]> = {
  emails: [
    { required: true, message: '请至少填写一个通知邮箱', trigger: 'change' },
    {
      validator: (_rule, value) => {
        const invalidEmails = getInvalidEmails(Array.isArray(value) ? value : []);
        if (invalidEmails.length > 0) {
          return Promise.reject(new Error(`邮箱格式不符合要求：${invalidEmails.join(', ')}`));
        }
        return Promise.resolve();
      },
      trigger: 'change',
    },
  ],
  name: [{ required: true, message: '请输入规则名称', trigger: 'blur' }],
  severity: [{ required: true, message: '请选择告警级别', trigger: 'change' }],
  templateId: [{ required: true, message: '请选择通知模板', trigger: 'change' }],
  type: [{ required: true, message: '请选择告警类型', trigger: 'change' }],
};

const drawerTitle = computed(() => {
  if (drawerMode.value === 'create') {
    return '新增告警规则';
  }

  return isEditingCrashRule.value ? '修改崩溃告警通知邮箱' : '编辑告警规则';
});

const selectedTypeMeta = computed(() => {
  return TYPE_OPTIONS.find((item) => item.value === formModel.type) ?? DEFAULT_TYPE_META;
});

const isCrashAlert = computed(() => formModel.type === CRASH_TYPE);

const isEditingCrashRule = computed(() => {
  return drawerMode.value === 'edit' && formModel.type === CRASH_TYPE;
});

const filteredTemplates = computed(() => {
  if (isCrashAlert.value) {
    return [];
  }

  return templates.value.filter((item) => {
    if (!item.enabled) {
      return false;
    }

    if (!item.alertTypes || item.alertTypes.length === 0) {
      return true;
    }

    return item.alertTypes.includes(formModel.type);
  });
});

const filteredTemplateOptions = computed(() => {
  return filteredTemplates.value.map((item) => ({
    description: item.description,
    label: item.name,
    value: item.id,
  }));
});

const templateSelectOptions = computed(() => {
  if (isCrashAlert.value) {
    return [];
  }

  const hasSelected = filteredTemplateOptions.value.some(
    (item) => item.value === formModel.templateId,
  );

  if (!formModel.templateId || hasSelected) {
    return filteredTemplateOptions.value;
  }

  return [
    ...filteredTemplateOptions.value,
    {
      description: '当前规则绑定模板（该模板当前不适配所选告警类型）',
      disabled: true,
      label: '当前已绑定模板',
      value: formModel.templateId,
    },
  ];
});

const gridOptions: VxeGridProps<AlertApi.AlertRule> = {
  columns: [
    { fixed: 'left', title: '序号', type: 'seq', width: 70 },
    { field: 'name', title: '规则名称', minWidth: 170 },
    { field: 'type', title: '告警类型', minWidth: 180, slots: { default: 'type' } },
    { field: 'severity', title: '告警级别', width: 110, slots: { default: 'severity' } },
    { field: 'templateName', title: '邮件模板', minWidth: 220, slots: { default: 'templateName' } },
    { field: 'emails', title: '通知邮箱', minWidth: 260, slots: { default: 'emails' } },
    { field: 'enabled', title: '状态', width: 100, slots: { default: 'enabled' } },
    { field: 'action', fixed: 'right', title: '操作', width: 180, slots: { default: 'action' } },
  ],
  rowConfig: { isHover: true },
  proxyConfig: {
    ajax: {
      query: async () => {
        const items = await getRulesApi();

        const sortedItems = [...items].sort((a, b) => {
          if (a.type === CRASH_TYPE && b.type !== CRASH_TYPE) return -1;
          if (a.type !== CRASH_TYPE && b.type === CRASH_TYPE) return 1;
          return 0;
        });

        return { items: sortedItems, total: sortedItems.length };
      },
    },
  },
};

const [Grid, gridApi] = useVbenVxeGrid({ gridOptions });

function normalizeEmails(values: string[]) {
  return [...new Set(values.map((item) => item.trim()).filter(Boolean))];
}

function getInvalidEmails(values: string[]) {
  return normalizeEmails(values).filter((item) => !EMAIL_PATTERN.test(item));
}

function handleEmailChange(values: string[]) {
  const normalized = normalizeEmails(values);
  const invalidEmails = normalized.filter((item) => !EMAIL_PATTERN.test(item));

  if (invalidEmails.length > 0) {
    message.warning(`邮箱格式不符合要求，已移除：${invalidEmails.join(', ')}`);
  }

  formModel.emails = normalized.filter((item) => EMAIL_PATTERN.test(item));
}

function isCrashRule(row: AlertApi.AlertRule) {
  return row.type === CRASH_TYPE;
}

function formatAlertType(type: string) {
  return TYPE_OPTIONS.find((item) => item.value === type)?.label ?? type;
}

function getSeverityMeta(severity: AlertApi.RuleSeverity) {
  return SEVERITY_OPTIONS.find((item) => item.value === severity) ?? DEFAULT_SEVERITY_META;
}

function getTemplateDisplayName(row: AlertApi.AlertRule) {
  if (row.type === CRASH_TYPE) {
    return row.templateName || CRASH_FIXED_TEMPLATE_NAME;
  }

  return row.templateName || '--';
}

function resetForm() {
  formModel.name = '';
  formModel.type = CALLBACK_TYPE;
  formModel.severity = 'critical';
  formModel.emails = [];
  formModel.templateId = '';
  formModel.enabled = true;
  editingRuleId.value = '';
}

async function fetchTemplates() {
  templates.value = await getTemplatesApi();
}

async function openCreateDrawer() {
  await fetchTemplates();
  drawerMode.value = 'create';
  resetForm();
  drawerOpen.value = true;
}

async function openEditDrawer(row: AlertApi.AlertRule) {
  await fetchTemplates();

  drawerMode.value = 'edit';
  editingRuleId.value = row.id;
  formModel.name = row.name;
  formModel.type = row.type;
  formModel.severity = row.severity;
  formModel.emails = [...row.emails];
  formModel.templateId = row.type === CRASH_TYPE ? CRASH_FIXED_TEMPLATE_ID : row.templateId ?? '';
  formModel.enabled = row.type === CRASH_TYPE ? true : row.enabled;
  drawerOpen.value = true;
}

function gotoTemplateManager() {
  router.push('/alert/templates');
}

function closeDrawer() {
  drawerOpen.value = false;
  formRef.value?.clearValidate();
}

async function handleSave() {
  try {
    formModel.emails = normalizeEmails(formModel.emails);
    const invalidEmails = getInvalidEmails(formModel.emails);

    if (invalidEmails.length > 0) {
      message.warning(`邮箱格式不符合要求：${invalidEmails.join(', ')}`);
      return;
    }

    if (isCrashAlert.value) {
      formModel.templateId = CRASH_FIXED_TEMPLATE_ID;
      formModel.enabled = true;
    }

    await formRef.value?.validate();

    if (formModel.emails.length === 0) {
      message.warning('请至少填写一个通知邮箱');
      return;
    }

    if (!isCrashAlert.value && !formModel.templateId) {
      message.warning('请选择通知模板');
      return;
    }

    const payload: AlertApi.AlertRulePayload = isEditingCrashRule.value
      ? {
          condition: '',
          emails: [...formModel.emails],
          enabled: true,
          name: formModel.name,
          severity: formModel.severity,
          templateId: CRASH_FIXED_TEMPLATE_ID,
          type: CRASH_TYPE,
        }
      : {
          condition: '',
          emails: [...formModel.emails],
          enabled: formModel.enabled,
          name: formModel.name,
          severity: formModel.severity,
          templateId: formModel.templateId,
          type: formModel.type,
        };

    saving.value = true;

    if (drawerMode.value === 'create') {
      await createRuleApi(payload);
      message.success('规则创建成功');
    } else {
      await updateRuleApi(editingRuleId.value, payload);
      message.success(isEditingCrashRule.value ? '通知邮箱更新成功' : '规则更新成功');
    }

    closeDrawer();
    await gridApi.reload();
  } finally {
    saving.value = false;
  }
}

async function handleDelete(row: AlertApi.AlertRule) {
  if (isCrashRule(row)) {
    message.warning('崩溃告警为系统内置规则，不允许删除');
    return;
  }

  await deleteRuleApi(row.id);
  message.success('规则已删除');
  await gridApi.reload();
}

watch(
  () => formModel.type,
  () => {
    if (isCrashAlert.value) {
      formModel.templateId = CRASH_FIXED_TEMPLATE_ID;
      formModel.enabled = true;
      return;
    }

    const hasCurrent = filteredTemplates.value.some((item) => item.id === formModel.templateId);

    if (!hasCurrent) {
      formModel.templateId = '';
    }
  },
);

onMounted(async () => {
  await fetchTemplates();
});
</script>

<template>
  <Page title="告警规则" description="用于配置告警级别与通知策略">
    <div class="mb-4 flex items-center justify-between">
      <div class="rule-legend">
        <Tag v-for="item in TYPE_OPTIONS" :key="item.value">{{ item.label }}</Tag>
      </div>

      <Space>
        <Button @click="gotoTemplateManager">通知模板</Button>
        <Button type="primary" @click="openCreateDrawer">新增规则</Button>
      </Space>
    </div>

    <Grid>
      <template #type="{ row }">
        <span class="plain-cell-text">{{ formatAlertType(row.type) }}</span>
      </template>

      <template #severity="{ row }">
        <Tag :color="getSeverityMeta(row.severity).color">
          {{ getSeverityMeta(row.severity).label }}
        </Tag>
      </template>

      <template #emails="{ row }">
        <div class="email-cell">
          <Tag v-for="email in row.emails.slice(0, 2)" :key="email" class="email-tag">
            {{ email }}
          </Tag>

          <Tooltip v-if="row.emails.length > 2">
            <template #title>
              <div class="email-tooltip">
                <div v-for="email in row.emails" :key="email">
                  {{ email }}
                </div>
              </div>
            </template>

            <Tag class="email-more">+{{ row.emails.length - 2 }}</Tag>
          </Tooltip>
        </div>
      </template>


      <template #templateName="{ row }">
        <span>{{ getTemplateDisplayName(row) }}</span>
      </template>

      <template #enabled="{ row }">
        <Tag :color="row.enabled ? 'success' : 'default'">
          {{ row.enabled ? '启用' : '停用' }}
        </Tag>
      </template>

      <template #action="{ row }">
        <Space>
          <Button type="link" @click="openEditDrawer(row)">
            {{ isCrashRule(row) ? '修改邮箱' : '编辑' }}
          </Button>

          <Popconfirm
            v-if="!isCrashRule(row)"
            title="确认删除该规则吗？"
            ok-text="删除"
            cancel-text="取消"
            @confirm="handleDelete(row)"
          >
            <Button danger type="link">删除</Button>
          </Popconfirm>
        </Space>
      </template>
    </Grid>

    <Drawer
      :open="drawerOpen"
      :title="drawerTitle"
      :width="760"
      destroy-on-close
      @close="closeDrawer"
    >
      <Form ref="formRef" :model="formModel" :rules="formRules" layout="vertical">
        <div class="form-section">
          <div class="form-section__title">基本信息</div>

          <div class="form-grid">
            <Form.Item label="规则名称" name="name">
              <Input
                v-model:value="formModel.name"
                :disabled="isEditingCrashRule"
                placeholder="请输入规则名称"
              />
            </Form.Item>

            <Form.Item label="告警级别" name="severity">
              <Select
                v-model:value="formModel.severity"
                :disabled="isEditingCrashRule"
                :options="SEVERITY_OPTIONS.map((item) => ({ label: item.label, value: item.value }))"
              />
            </Form.Item>
          </div>

          <Form.Item label="告警类型" name="type">
            <Select
              v-model:value="formModel.type"
              :disabled="drawerMode === 'create' || isEditingCrashRule"
              :options="CREATE_TYPE_OPTIONS.map((item) => ({ label: item.label, value: item.value }))"
            />
          </Form.Item>

          <div class="type-hint">{{ selectedTypeMeta.description }}</div>
        </div>

        <div class="form-section">
          <div class="form-section__title">通知配置</div>

          <Form.Item label="通知邮箱" name="emails" class="mb-2">
            <Select
              v-model:value="formModel.emails"
              mode="tags"
              :token-separators="[',', ';', ' ']"
              placeholder="输入邮箱，支持批量粘贴与分隔符"
              @change="handleEmailChange"
            />
          </Form.Item>

          <div class="form-tip">支持录入多个邮箱，系统自动去重并过滤空值。</div>

          <template v-if="isCrashAlert">
            <Form.Item label="邮件模板" name="templateId" class="mb-2 mt-4">
              <Input :value="CRASH_FIXED_TEMPLATE_NAME" disabled />
            </Form.Item>

            <div class="form-tip">{{ CRASH_FIXED_TEMPLATE_DESC }}</div>
            <div v-if="isEditingCrashRule" class="form-tip form-tip--warn">
              崩溃告警为系统内置规则，仅允许修改通知邮箱。
            </div>
          </template>

          <template v-else>
            <Form.Item label="邮件模板" name="templateId" class="mb-2 mt-4">
              <Select
                v-model:value="formModel.templateId"
                :options="templateSelectOptions"
                placeholder="请选择邮件模板"
              />
            </Form.Item>

            <div v-if="filteredTemplateOptions.length === 0" class="form-tip form-tip--warn">
              当前告警类型暂无可用模板，请先在模板管理中新增或启用模板。
            </div>

            <Button type="link" class="!px-0" @click="gotoTemplateManager">
              前往模板管理
            </Button>
          </template>

          <Form.Item label="是否启用" name="enabled" class="mb-0">
            <Switch v-model:checked="formModel.enabled" :disabled="isEditingCrashRule" />
          </Form.Item>
        </div>
      </Form>

      <template #footer>
        <div class="drawer-footer">
          <Space>
            <Button @click="closeDrawer">取消</Button>
            <Button type="primary" :loading="saving" @click="handleSave">保存规则</Button>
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

.rule-legend {
  align-items: center;
  display: flex;
  gap: 6px;
}

.plain-cell-text {
  color: var(--ant-color-text);
  display: inline-block;
  font-size: 13px;
  line-height: 1.55;
}

.form-section {
  background: var(--ant-color-bg-container);
  border: 1px solid var(--ant-color-border-secondary, rgb(226 232 240));
  border-radius: 12px;
  margin-bottom: 14px;
  padding: 14px 14px 10px;
}

.form-section__title {
  color: var(--ant-color-text);
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 10px;
}

.form-grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.type-hint,
.form-tip {
  color: var(--ant-color-text-secondary);
  font-size: 13px;
  line-height: 1.6;
}

.form-tip--warn {
  color: var(--ant-color-warning-text, rgb(180 83 9));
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

@media (max-width: 900px) {
  .form-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

.email-cell {
  align-items: center;
  display: flex;
  gap: 4px;
  max-width: 100%;
  overflow: hidden;
}

.email-tag {
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.email-more {
  cursor: pointer;
  flex-shrink: 0;
}

.email-tooltip {
  max-width: 360px;
  word-break: break-all;
}

</style>
