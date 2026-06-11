import { dpdkRequestClient } from '#/api/request';

export namespace AlertApi {
  export type RuleSeverity = 'critical' | 'warning' | 'info';

  export type TemplateFieldType =
    | 'call_chain'
    | 'crash_report'
    | 'fix_suggestion'
    | 'log_excerpt'
    | 'metric_snapshot'
    | 'other';

  export interface AlertRule {
    id: string;
    name: string;
    type: string;
    severity: RuleSeverity;
    condition: string;
    emails: string[];
    templateId?: string;
    templateName?: string;
    enabled: boolean;
  }

  export interface AlertRulePayload {
    name: string;
    type: string;
    severity: RuleSeverity;
    condition: string;
    emails: string[];
    templateId?: string;
    enabled: boolean;
  }

  export interface TemplateField {
    key: string;
    label: string;
    description?: string;
    sampleValue?: string;
    supportedAlertTypes?: string[];
    type: TemplateFieldType;
  }

  export interface NotificationTemplate {
    id: string;
    name: string;
    description?: string;
    alertTypes: string[];
    subjectTemplate: string;
    fieldOrder: string[];
    enabled: boolean;
    createdAt?: string;
    updatedAt?: string;
  }

  export interface NotificationTemplatePayload {
    name: string;
    description?: string;
    alertTypes: string[];
    subjectTemplate: string;
    fieldOrder: string[];
    enabled: boolean;
  }

  export interface SmtpConfig {
    host: string;
    port: number;
    ssl: boolean;
    sender: string;
    username: string;
    password: string;
  }

  export type MailAlertLevel = 'P1' | 'P2' | 'P3';
  export type MailSendStatus = 'success' | 'failed';

  export interface MailLog {
    id: number;
    sent_at: string;
    sender: string;
    receivers: string;
    subject: string;
    alert_level: MailAlertLevel;
    status: MailSendStatus;
    error_message: string;
  }

  export interface MailLogQuery {
    start_time?: string;
    end_time?: string;
    status?: MailSendStatus;
  }

  export interface MailLogListResponse {
    items: MailLog[];
    total: number;
  }

}

const CRASH_TYPE = 'crash_event';

interface AlertRuleListResponse {
  items: Array<{
    id: number | string;
    name: string;
    alert_type: string;
    severity: AlertApi.RuleSeverity;
    emails?: string[];
    template_id?: number | string | null;
    template_name?: string | null;
    enabled: boolean | number;
    remark?: string | null;
    create_time?: string;
    update_time?: string;
  }>;
  total: number;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const TEMPLATE_FIELDS: AlertApi.TemplateField[] = [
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
    sampleValue: '检测到 MBUF 内存池严重不足，当前空闲率低于阈值。',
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

export async function getSmtpConfigApi() {
  return dpdkRequestClient.get<AlertApi.SmtpConfig>('/alert/smtp-config');
}

export async function saveSmtpConfigApi(data: AlertApi.SmtpConfig) {
  return dpdkRequestClient.post<{ ok: boolean }>('/alert/smtp-config', data);
}

export async function verifySmtpConnectionApi(data: AlertApi.SmtpConfig) {
  return dpdkRequestClient.post<{ ok: boolean }>('/alert/smtp-config/test', data);
}

export async function getRulesApi() {
  const res = await dpdkRequestClient.get<AlertRuleListResponse>('/alert/alert-rules');

  const items = res.items.map((item) => ({
    id: String(item.id),
    name: item.name || '',
    type: item.alert_type || '',
    severity: item.severity,
    condition: item.remark || '',
    emails: Array.isArray(item.emails) ? item.emails : [],
    templateId: item.template_id == null ? undefined : String(item.template_id),
    templateName: item.template_name || '',
    enabled: item.alert_type === CRASH_TYPE ? true : Boolean(item.enabled),
  }));

  return items.sort((a, b) => {
    if (a.type === CRASH_TYPE && b.type !== CRASH_TYPE) return -1;
    if (a.type !== CRASH_TYPE && b.type === CRASH_TYPE) return 1;
    return 0;
  });
}

export async function createRuleApi(data: AlertApi.AlertRulePayload) {
  if (data.type === CRASH_TYPE) {
    throw new Error('崩溃告警规则为系统内置规则，不允许新增');
  }

  return dpdkRequestClient.post('/alert/alert-rules', {
    name: data.name,
    alert_type: data.type,
    severity: data.severity,
    emails: data.emails,
    template_id: data.templateId,
    enabled: data.enabled,
    remark: data.condition,
  });
}

export async function updateRuleApi(id: string, data: AlertApi.AlertRulePayload) {
  return dpdkRequestClient.put(`/alert/alert-rules/${id}`, {
    name: data.name,
    alert_type: data.type,
    severity: data.severity,
    emails: data.emails,
    template_id: data.templateId,
    enabled: data.enabled,
    remark: data.condition,
  });
}

export async function deleteRuleApi(id: string) {
  return dpdkRequestClient.delete<{ ok: boolean }>(`/alert/alert-rules/${id}`);
}

export async function getMailLogsApi(params?: AlertApi.MailLogQuery) {
  return dpdkRequestClient.get<AlertApi.MailLogListResponse>('/alert/mail-logs', {
    params,
  });
}


export async function getTemplateFieldsApi() {
  return clone(TEMPLATE_FIELDS);
}

export async function getTemplatesApi() {
  return dpdkRequestClient.get<AlertApi.NotificationTemplate[]>('/alert/templates');
}

export async function createTemplateApi(data: AlertApi.NotificationTemplatePayload) {
  return dpdkRequestClient.post<AlertApi.NotificationTemplate>('/alert/templates', {
    name: data.name,
    description: data.description || '',
    alertTypes: ['callback_event'],
    subjectTemplate: data.subjectTemplate,
    fieldOrder: data.fieldOrder,
    enabled: data.enabled,
  });
}

export async function updateTemplateApi(id: string, data: AlertApi.NotificationTemplatePayload) {
  return dpdkRequestClient.put<AlertApi.NotificationTemplate>(`/alert/templates/${id}`, {
    name: data.name,
    description: data.description || '',
    alertTypes: ['callback_event'],
    subjectTemplate: data.subjectTemplate,
    fieldOrder: data.fieldOrder,
    enabled: data.enabled,
  });
}

export async function deleteTemplateApi(id: string) {
  return dpdkRequestClient.delete<{ ok: boolean }>(`/alert/templates/${id}`);
}
