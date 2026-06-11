import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/case',
    name: 'Case',
    component: () => import('#/views/case/index.vue'),
    meta: {
      icon: 'mdi:post-outline',
      keepAlive: true,
      order: 1000,
      title: '案例库',
    },
  },
]

export default routes;
