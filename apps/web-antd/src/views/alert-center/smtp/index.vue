<script lang="ts" setup>
import { computed, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  getSmtpConfigApi,
  saveSmtpConfigApi,
  verifySmtpConnectionApi,
  type AlertApi,
} from '#/api';

import {
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Space,
  Switch,
  Tag,
  message,
} from 'ant-design-vue';
import type { FormInstance } from 'ant-design-vue';

interface SmtpFormModel extends AlertApi.SmtpConfig {}

type CheckStatus = 'failed' | 'idle' | 'success';

const loading = ref(false);
const saving = ref(false);
const checking = ref(false);
const formRef = ref<FormInstance>();
const lastCheckStatus = ref<CheckStatus>('idle');
const lastCheckMessage = ref('尚未进行连接校验');
const lastCheckTime = ref('');

const formModel = reactive<SmtpFormModel>({
  host: '',
  port: 465,
  ssl: true,
  sender: '',
  username: '',
  password: '',
});

const formRules: Record<string, any[]> = {
  host: [{ required: true, message: '请输入 SMTP 服务器地址', trigger: 'blur' }],
  port: [{ required: true, message: '请输入端口', trigger: 'change' }],
  sender: [{ required: true, message: '请输入发件人邮箱', trigger: 'blur' }],
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
};

const portPresets = [
  { description: 'SSL/TLS 常见端口', label: '465 / SSL', port: 465, ssl: true },
  { description: 'STARTTLS 常见端口', label: '587 / STARTTLS', port: 587, ssl: false },
  { description: '传统明文端口（不推荐公网）', label: '25 / Plain', port: 25, ssl: false },
];

const securityMode = computed(() => {
  return formModel.ssl ? 'SSL/TLS' : 'STARTTLS / Plain';
});

const portHint = computed(() => {
  return formModel.ssl
    ? 'SSL 模式建议端口 465；若使用 STARTTLS，请关闭 SSL 并改用 587。'
    : '非 SSL 模式常见端口 587 或 25，建议优先使用 587。';
});

const statusTag = computed(() => {
  if (lastCheckStatus.value === 'success') {
    return { color: 'success', text: '校验通过' };
  }

  if (lastCheckStatus.value === 'failed') {
    return { color: 'error', text: '校验失败' };
  }

  return { color: 'default', text: '未校验' };
});

function fillForm(data: Partial<AlertApi.SmtpConfig>) {
  formModel.host = data.host ?? '';
  formModel.port = data.port ?? 465;
  formModel.ssl = data.ssl ?? true;
  formModel.sender = data.sender ?? '';
  formModel.username = data.username ?? '';
  formModel.password = data.password ?? '';
}

function applyPortPreset(port: number, ssl: boolean) {
  formModel.port = port;
  formModel.ssl = ssl;
}

function updateLastCheck(status: CheckStatus, messageText: string) {
  lastCheckStatus.value = status;
  lastCheckMessage.value = messageText;
  lastCheckTime.value = new Date().toLocaleString('zh-CN', { hour12: false });
}

async function fetchSmtpConfig() {
  loading.value = true;
  try {
    const data = await getSmtpConfigApi();
    fillForm(data);
  } finally {
    loading.value = false;
  }
}

async function handleSave() {
  try {
    await formRef.value?.validate();
    saving.value = true;
    await saveSmtpConfigApi({ ...formModel });
    message.success('SMTP 配置已保存');
  } finally {
    saving.value = false;
  }
}

async function handleConnectionCheck() {
  try {
    await formRef.value?.validate();

    if (!formModel.password?.trim()) {
      const errorText = '连接校验需要填写密码或授权码';
      updateLastCheck('failed', errorText);
      message.warning(errorText);
      return;
    }

    checking.value = true;
    await verifySmtpConnectionApi({ ...formModel });
    updateLastCheck('success', '连接校验成功，可用于发送告警通知');
    message.success('SMTP 连接校验成功');
  } catch (error: any) {
    const errorText =
      error?.message || '连接校验失败，请检查服务器地址、端口、SSL 与授权信息';
    updateLastCheck('failed', errorText);
  } finally {
    checking.value = false;
  }
}

onMounted(() => {
  fetchSmtpConfig();
});
</script>

<template>
  <Page title="邮件配置（SMTP）" description="用于配置告警邮件发送通道，并在保存前完成连通性校验">
    <div class="smtp-layout">
      <Card :loading="loading" class="smtp-info-card">
        <div class="smtp-info-header">
          <h3>SMTP 通道状态</h3>
          <Tag :color="statusTag.color">{{ statusTag.text }}</Tag>
        </div>

        <div class="smtp-info-list">
          <div class="info-row">
            <span class="info-row__label">安全模式</span>
            <span class="info-row__value">{{ securityMode }}</span>
          </div>
          <div class="info-row">
            <span class="info-row__label">服务器</span>
            <span class="info-row__value">{{ formModel.host || '--' }}</span>
          </div>
          <div class="info-row">
            <span class="info-row__label">端口</span>
            <span class="info-row__value">{{ formModel.port || '--' }}</span>
          </div>
          <div class="info-row">
            <span class="info-row__label">最近校验</span>
            <span class="info-row__value">{{ lastCheckTime || '--' }}</span>
          </div>
        </div>

        <div class="smtp-check-result">
          <div class="smtp-check-result__title">校验反馈</div>
          <div class="smtp-check-result__desc">{{ lastCheckMessage }}</div>
        </div>

        <div class="smtp-guidance">
          <div class="smtp-guidance__item">建议使用专用告警邮箱，避免与人工邮件混用。</div>
          <div class="smtp-guidance__item">如邮箱服务商启用二次验证，请使用授权码而非登录密码。</div>
          <div class="smtp-guidance__item">配置变更后先“连接校验”，通过后再“保存配置”。</div>
        </div>
      </Card>

      <Card :loading="loading" class="smtp-form-card">
        <Form ref="formRef" :model="formModel" :rules="formRules" layout="vertical">
          <div class="form-section">
            <div class="form-section__title">服务器信息</div>
            <div class="form-grid">
              <Form.Item label="SMTP 服务器" name="host">
                <Input v-model:value="formModel.host" placeholder="请输入 SMTP 服务器地址" />
              </Form.Item>

              <Form.Item label="端口" name="port">
                <InputNumber
                  v-model:value="formModel.port"
                  class="w-full"
                  :min="1"
                  :max="65535"
                />
              </Form.Item>
            </div>

            <div class="port-presets">
              <span class="port-presets__label">常见端口：</span>
              <Space wrap>
                <Button
                  v-for="preset in portPresets"
                  :key="preset.label"
                  size="small"
                  @click="applyPortPreset(preset.port, preset.ssl)"
                >
                  {{ preset.label }}
                </Button>
              </Space>
            </div>

            <Form.Item label="启用 SSL" name="ssl" class="mb-2 mt-3">
              <Switch v-model:checked="formModel.ssl" />
            </Form.Item>
            <div class="field-tip">{{ portHint }}</div>
          </div>

          <div class="form-section">
            <div class="form-section__title">认证信息</div>

            <Form.Item label="发件人邮箱" name="sender">
              <Input v-model:value="formModel.sender" placeholder="请输入发件人邮箱" />
            </Form.Item>

            <div class="form-grid">
              <Form.Item label="用户名" name="username">
                <Input v-model:value="formModel.username" placeholder="通常与发件人邮箱一致" />
              </Form.Item>

              <Form.Item label="密码 / 授权码" name="password">
                <Input.Password
                  v-model:value="formModel.password"
                  placeholder="留空表示保存时沿用旧密码；连接校验需填写"
                />
              </Form.Item>
            </div>
          </div>

          <div class="form-actions">
            <Button :loading="checking" @click="handleConnectionCheck">连接校验</Button>
            <Button type="primary" :loading="saving" @click="handleSave">保存配置</Button>
          </div>
        </Form>
      </Card>
    </div>
  </Page>
</template>

<style scoped>
.smtp-layout {
  --smtp-text-strong: var(--ant-color-text, rgb(15 23 42));
  --smtp-text-muted: var(--ant-color-text-secondary, rgb(100 116 139));

  display: grid;
  gap: 16px;
  grid-template-columns: minmax(280px, 360px) minmax(520px, 1fr);
}

.dark .smtp-layout {
  --smtp-text-strong: rgb(226 232 240);
  --smtp-text-muted: rgb(148 163 184);
}

.smtp-info-card,
.smtp-form-card {
  border-radius: 12px;
}

.smtp-info-header {
  align-items: center;
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
}

.smtp-info-header h3 {
  color: var(--smtp-text-strong);
  font-size: 16px;
  font-weight: 600;
  margin: 0;
}

.smtp-info-list {
  border: 1px solid var(--ant-color-border-secondary, rgb(226 232 240));
  border-radius: 10px;
  margin-bottom: 12px;
  overflow: hidden;
}

.info-row {
  align-items: center;
  background: var(--ant-color-bg-container, rgb(255 255 255));
  border-top: 1px solid var(--ant-color-border-secondary, rgb(226 232 240));
  display: flex;
  justify-content: space-between;
  padding: 8px 10px;
}

.info-row:first-child {
  border-top: 0;
}

.info-row__label {
  color: var(--smtp-text-muted);
  font-size: 12px;
}

.info-row__value {
  color: var(--smtp-text-strong);
  font-size: 13px;
  font-weight: 500;
  margin-left: 12px;
  text-align: right;
}

.smtp-check-result {
  background: var(--ant-color-bg-container, transparent);
  border: 1px solid var(--ant-color-border-secondary, rgba(148, 163, 184, 0.28));
  border-radius: 8px;
  margin-bottom: 12px;
  padding: 10px;
}

.smtp-check-result__title {
  color: var(--smtp-text-strong);
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 4px;
}

.smtp-check-result__desc {
  color: var(--smtp-text-muted);
  font-size: 12px;
  line-height: 1.6;
}

.smtp-guidance {
  display: grid;
  gap: 6px;
}

.smtp-guidance__item {
  color: var(--smtp-text-muted);
  font-size: 12px;
  line-height: 1.6;
}

.form-section {
  border: 1px solid var(--ant-color-border-secondary, rgb(226 232 240));
  border-radius: 12px;
  margin-bottom: 14px;
  padding: 14px 14px 8px;
}

.form-section__title {
  color: var(--smtp-text-strong);
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 10px;
}

.form-grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.port-presets {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.port-presets__label,
.field-tip {
  color: var(--smtp-text-muted);
  font-size: 12px;
  line-height: 1.6;
}

.form-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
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

@media (max-width: 980px) {
  .smtp-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .form-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
