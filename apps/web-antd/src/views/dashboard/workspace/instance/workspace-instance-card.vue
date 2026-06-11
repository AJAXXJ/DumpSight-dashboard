<script setup lang="ts">
import type { ClientApi } from '#/api';
import { Card, CardContent, CardHeader, CardTitle } from '@vben/common-ui';
import { EllipsisText } from '@vben/common-ui';
import { Badge } from 'ant-design-vue';
import { useRoute, useRouter } from 'vue-router';
interface Props {
  instance: ClientApi.InstanceItem;
}
const route = useRoute();
const router = useRouter();
defineOptions({
  name: 'InstanceCard',
});

function handleMonitorAction(instance: ClientApi.InstanceItem) {
router.push(`/monitor/${route.params.client_id}/${instance.pid}`);
}


withDefaults(defineProps<Props>(), {});
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle class="text-xl flex items-center justify-between">
        <span>实例进程 PID: {{ instance.pid }}</span>

        <button class="px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
          @click="handleMonitorAction(instance)">
          查看监控
        </button>
      </CardTitle>
    </CardHeader>
    <CardContent>

      <div class="grid grid-cols-1 gap-y-3 text-sm">

        <!-- 启动时间 -->
        <div class="flex">
          <span class="w-20 text-gray-500 shrink-0">启动时间</span>
          <span class="flex-1 break-all">
            {{ instance.start_time }}
          </span>
        </div>


        <div class="grid grid-cols-2 gap-x-6">

          <div class="flex">
            <span class="w-20 text-gray-500 shrink-0">file-prefix</span>
            <span class="flex-1 break-all">

              <EllipsisText :max-width="200">
                {{ instance.file_prefix }}
              </EllipsisText>

            </span>
          </div>

          <!-- instance编号 -->
          <div class="flex">
            <span class="w-20 text-gray-500 shrink-0">instance</span>
            <span class="flex-1 break-all">
              {{ instance.instance }}
            </span>
          </div>

        </div>

        <div class="grid grid-cols-2 gap-x-6">


          <!-- exe_name -->
          <div class="flex">
            <span class="w-14 text-gray-500 shrink-0">程序</span>
            <span class="flex-1 break-all">
              <EllipsisText :max-width="200">
                {{ instance.exe_name }}
              </EllipsisText>
            </span>
          </div>


          <!-- status -->
          <div class="flex items-center gap-2">
            <span class="w-14 text-gray-500 shrink-0">状态</span>
            <Badge class="flex items-center" :status="instance.status === 'running' ? 'success' : 'error'"
              :text="instance.status" />
          </div>

        </div>

        <!-- file_prefix -->



      </div>

    </CardContent>
  </Card>
</template>
