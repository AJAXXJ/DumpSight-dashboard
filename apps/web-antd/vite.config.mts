import { defineConfig } from '@vben/vite-config';

export default defineConfig(async () => {
  return {
    application: {},
    vite: {
      server: {
        proxy: {
          '/api': {
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/api/, ''),
            // mock代理目标地址
            target: 'http://localhost:5320/api',
            ws: true,
          },
          '/dpdk': {
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/dpdk/, ''),
            // 真实地址
            target: 'http://localhost:5000/dpdk',
            ws: true,
          },
        },
      },
    },
  };
});
