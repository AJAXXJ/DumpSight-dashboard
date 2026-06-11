import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/alert-center',
    name: 'AlertCenter',
    meta: {
      icon: 'mdi:bell-outline',
      order: 1001,
      title: '告警中心',
    },
    children: [
      {
        path: '/alert/rules',
        name: 'AlertRules',
        component: () => import('#/views/alert-center/rules/index.vue'),
        meta: {
          icon: 'mdi:shield-alert-outline',
          title: '告警规则',
        },
      },
      {
        path: '/alert/smtp',
        name: 'AlertSmtp',
        component: () => import('#/views/alert-center/smtp/index.vue'),
        meta: {
          icon: 'carbon:email',
          title: '邮件配置（SMTP）',
        },
      },
      {
        path: '/alert/templates',
        name: 'AlertTemplates',
        component: () => import('#/views/alert-center/templates/index.vue'),
        meta: {
          icon: 'carbon:template',
          title: '通知模板',
        },
      },
      {
        path: '/alert/logs',
        name: 'AlertLogs',
        component: () => import('#/views/alert-center/logs/index.vue'),
        meta: {
          icon: 'carbon:time',
          title: '邮件记录',
        },
      },
    ],
  },
];

export default routes;