import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/instance/:client_id',
    name: 'InstanceList',
    component: () =>
      import('#/views/dashboard/workspace/instance/index.vue'),
    meta: {
      hideInMenu: true,
      title: '实例列表',
      icon: 'ic:baseline-view-in-ar',
    },
  }
];

export default routes;
