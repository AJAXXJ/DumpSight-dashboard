<script setup lang="ts">
import type { ClientApi } from '#/api';
import { Card, CardContent, CardHeader, CardTitle } from '@vben/common-ui';
import { EllipsisText } from '@vben/common-ui';
import { Badge } from 'ant-design-vue';
import { VbenCountToAnimator } from '@vben/common-ui';
import { useRouter } from 'vue-router';

const router = useRouter();

interface Props {
  client: ClientApi.ClientItem;
}

defineOptions({
  name: 'ClientCard',
});


function handleClientAction(client: ClientApi.ClientItem) {
  console.log(client.client_id)
}

function handleInstanceAction(client: ClientApi.ClientItem){
  router.push(`/instance/${client.client_id}`);
}

withDefaults(defineProps<Props>(), {});
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle class="text-xl flex items-center justify-between">

        <span>
          客户端 ID: {{ client.client_id }}
        </span>

        <!-- 按钮组 -->
        <div class="flex items-center gap-2">
          <!-- <button class="px-3 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600"
            @click="handleClientAction(client)">
            详细信息
          </button> -->

          <button class="px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
            @click="handleInstanceAction(client)">
            查看实例
          </button>
        </div>

      </CardTitle>
    </CardHeader>
    
    <CardContent>

      <div class="grid grid-cols-1 gap-y-3 text-sm">

        <!-- 创建时间 -->
        <div class="flex">
          <span class="w-20 text-gray-500 shrink-0">创建时间</span>
          <span class="flex-1 break-all">
            {{ client.created_time }}
          </span>
        </div>

        <!-- OS -->
        <div class="flex">
          <span class="w-20 text-gray-500 shrink-0">OS</span>
          <span class="flex-1 break-all">
            <EllipsisText :max-width="200">
              {{ client.os }}
            </EllipsisText>
          </span>
        </div>

        <div class="grid grid-cols-2 gap-x-6">
          <!-- hostname -->
          <div class="flex">
            <span class="w-20 text-gray-500 shrink-0">Hostname</span>
            <span class="flex-1 break-all">
              <EllipsisText :max-width="200">
                {{ client.hostname }}
              </EllipsisText>
            </span>
          </div>

          <!-- DPDK版本 -->
          <div class="flex">
            <span class="w-20 text-gray-500 shrink-0">DPDK版本</span>
            <span class="flex-1 break-all">
              <EllipsisText :max-width="200">
                {{ client.dpdk_version }}
              </EllipsisText>

            </span>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-x-4">

          <!-- DPDK实例数 -->
          <div class="flex items-center gap-2">
            <span class="w-20 text-gray-500 shrink-0">DPDK实例数</span>
            <span class="flex-1">
              <VbenCountToAnimator :duration="client.running_instances_pid_nums * 100"
                :end-val="client.running_instances_pid_nums" :start-val="0" />
            </span>
          </div>

          <!-- 状态 -->
          <div class="flex items-center gap-2">
            <span class="w-20 text-gray-500 shrink-0">状态</span>
            <Badge class="flex items-center" :status="client.alive ? 'success' : 'error'"
              :text="client.alive ? 'Alive' : 'Down'" />
          </div>

        </div>

      </div>

    </CardContent>
  </Card>
</template>
