import { defineOverridesPreferences } from '@vben/preferences';

/**
 * @description 项目配置文件
 * 只需要覆盖项目中的一部分配置，不需要的配置不用覆盖，会自动使用默认配置
 * !!! 更改配置后请清空缓存，否则可能不生效
 */
export const overridesPreferences = defineOverridesPreferences({
  // 修改应用名称
  app: {
    name: "DPDK-AI监控分析系统",
  },
  
  // 修改版权信息
  copyright: {
    companyName: 'XUT CV', // 修改公司名称
    companySiteLink: 'https://yourcompany.com', // 修改公司链接
    date: '2026', // 修改版权年份
    enable: false, // 启用版权显示
    icp: '粤ICP备12345678号', // 备案号
    icpLink: 'https://beian.miit.gov.cn', // 备案号链接
    settingShow: true, // 是否显示设置按钮
  },

  // 修改 logo 配置
  logo: {
    enable: true, // 启用 logo
    fit: 'contain', // 设置 logo 图片适应方式
    source: 'http://100.94.9.12:9100/common/dpdk_ai_icon.svg',  // 常规主题的 logo 地址
  },
});
