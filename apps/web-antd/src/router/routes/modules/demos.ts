import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/demos',
    name: 'Demos',
    component: () => import('#/views/demos/antd/index.vue'),
    meta: {
      icon: 'ic:baseline-view-in-ar',
      keepAlive: true,
      order: 1000,
      title: '崩溃报告',
    },
  },
]

export default routes;
