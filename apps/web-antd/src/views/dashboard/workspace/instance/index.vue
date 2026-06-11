<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { getInstanceListApi, type ClientApi } from '#/api';
import InstanceCard from './workspace-instance-card.vue'


const route = useRoute();

const instanceList = ref<ClientApi.InstanceItem[]>([]);



async function fetchInstanceList(client_id: string) {
  const res = await getInstanceListApi({
    client_id,
  });
  instanceList.value = res as unknown as ClientApi.InstanceItem[];
}


onMounted(() => {
  fetchInstanceList(route.params.client_id as string);
})
</script>

<template>
  <div class="p-5 grid grid-cols-4 gap-5">
    <InstanceCard v-for="item in instanceList" :key="item.pid" class="h-[200px]" :instance="item" />
  </div>

</template>
