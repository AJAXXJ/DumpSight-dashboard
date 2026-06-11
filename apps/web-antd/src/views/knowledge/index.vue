<script lang="ts" setup>
import { ref } from 'vue';
import { message, Modal } from 'ant-design-vue';
import { Upload, Button } from 'ant-design-vue';
import UploadOutlined from 'ant-design-vue';
import type { UploadFile } from 'ant-design-vue';
import { Page } from '@vben/common-ui';
import { getUploadUrlApi, pageKnowledgeApi, deleteKnowledgeApi, type KnowledgeApi } from '#/api/knowledge';
import type { VxeGridProps } from '#/adapter/vxe-table';
import { useVbenVxeGrid } from '#/adapter/vxe-table';

const fileList = ref<UploadFile[]>([]);

const customRequest = async (options: any) => {
  const { file, onSuccess, onError, onProgress } = options;
  try {
    const res = await getUploadUrlApi({ filename: file.name });
    const { url, object_name } = res;
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          onProgress({ percent: Math.round((e.loaded / e.total) * 100) });
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve();
        else reject(new Error(`Upload failed: ${xhr.status}`));
      };
      xhr.onerror = () => reject(new Error('Network error'));
      xhr.open('PUT', url);
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      xhr.send(file);
    });
    (file as any).objectName = object_name;
    onSuccess({ object_name }, file);
    message.success(`${file.name} 上传成功`);
    // 上传成功后刷新表格
    (await gridApi).reload();
  } catch (err: any) {
    onError(err);
    message.error(`${file.name} 上传失败：${err.message}`);
  }
};

const handleRemove = (file: UploadFile) => {
  console.log('remove', (file as any).objectName);
  return true;
};

interface RowType extends KnowledgeApi.KnowledgeItem { }

const gridOptions: VxeGridProps<RowType> = {
  columns: [
    { fixed: 'left', title: '序号', type: 'seq' },
    { field: 'filename', title: '文件名称', width: 400 },
    { field: 'filesize', title: '文件大小' },
    { field: 'filetype', title: '文件类型' },
    { field: 'create_time', title: '上传时间' },
    {
      field: 'action',
      fixed: 'right',
      title: '操作',
      width: 280,
      slots: { default: 'action' },
    },
  ],
  pagerConfig: {
    enabled: true,
    pageSize: 10,
    pageSizes: [10, 20, 50],
  },
  rowConfig: { isHover: true },
  proxyConfig: {
    ajax: {
      query: async ({ page }) => {
        const res = await pageKnowledgeApi({
          page_index: page.currentPage,
          page_size: page.pageSize,
        });
        return { items: res.items, total: res.total };
      },
    },
  },
};

// 解构出 gridApi 用于手动控制表格
const [Grid, gridApi] = useVbenVxeGrid({ gridOptions });

// 删除文件：二次确认 → 调接口 → 刷新表格
function deleteKnowledge(row: RowType) {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除文件「${row.filename}」吗？删除后不可恢复。`,
    okText: '确认删除',
    okType: 'danger',
    cancelText: '取消',
    onOk: async () => {
      try {
        await deleteKnowledgeApi(row.id);
        message.success('删除成功');
        (await gridApi).reload();
      } catch (err: any) {
        message.error(`删除失败：${err.message}`);
      }
    },
  });
}

// 查看文件：在新标签页打开 row.url
function checkFile(row: RowType) {
  if (!row.url) {
    message.warning('该文件暂无可访问的链接');
    return;
  }
  window.open(row.url, '_blank', 'noopener,noreferrer');
}

// 跨域场景的备用方案：fetch → Blob → 本地下载
async function downloadFile(row: RowType) {
  if (!row.url) {
    message.warning('该文件暂无可下载的链接');
    return;
  }

  try {
    message.loading({ content: '准备下载...', key: 'download' });
    const resp = await fetch(row.url);
    if (!resp.ok) throw new Error(`请求失败：${resp.status}`);

    const blob = await resp.blob();
    const blobUrl = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = row.filename ?? 'download';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    // 释放内存
    URL.revokeObjectURL(blobUrl);
    message.success({ content: '下载成功', key: 'download' });
  } catch (err: any) {
    message.error({ content: `下载失败：${err.message}`, key: 'download' });
  }
}
</script>

<template>
  <Page description="DPDK-AI分析知识库管理" title="DPDK 知识库">
    <template #extra>
      <Upload v-model:file-list="fileList" name="file" :custom-request="customRequest" :show-upload-list="true"
        :multiple="true" @remove="handleRemove">
        <Button>
          <UploadOutlined />
          上传到知识库
        </Button>
      </Upload>
    </template>

    <Grid>
      <template #action="{ row }">
        <Button type="link" @click="checkFile(row)">查看文件</Button>
        <Button type="link" @click="downloadFile(row)">下载文件</Button>
        <Button type="link" danger @click="deleteKnowledge(row)">删除文件</Button>
      </template>
    </Grid>

  </Page>
</template>
