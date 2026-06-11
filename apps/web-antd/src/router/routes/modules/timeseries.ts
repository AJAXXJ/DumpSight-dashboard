import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/monitor/:client_id/:pid',
    name: 'InstanceMonitor',
    component: () =>
      import('#/views/dashboard/workspace/instance/timeseries/index.vue'),
    meta: {
      hideInMenu: true,
      title: '实例监控',
      icon: 'lucide:area-chart',
    },
  }
];

export default routes;
