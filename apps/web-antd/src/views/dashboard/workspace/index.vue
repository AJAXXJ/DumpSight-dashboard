<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { getClientListApi, type ClientApi } from '#/api';
import ClientCard from './workspace-client-card.vue'


const clientList = ref<ClientApi.ClientItem[]>([]);

async function fetchClientList() {
  const res = await getClientListApi();
  clientList.value = res as unknown as ClientApi.ClientItem[];
}

onMounted(() => {
  fetchClientList();
})
</script>

<template>
  <div class="p-5 grid grid-cols-4 gap-5">
    <ClientCard v-for="item in clientList" :key="item.id" class="h-[200px]" :client="item"
      />
  </div>

</template>
