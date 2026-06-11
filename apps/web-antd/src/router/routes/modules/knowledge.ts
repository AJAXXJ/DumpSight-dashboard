import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/knowledge',
    name: 'Knowledge',
    component: () => import('#/views/knowledge/index.vue'),
    meta: {
      icon: 'mdi:book-open-variant-outline',
      keepAlive: true,
      order: 1000,
      title: '知识库',
    },
  },
]

export default routes;
