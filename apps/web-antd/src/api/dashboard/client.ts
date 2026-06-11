import { dpdkRequestClient } from '#/api/request';
import type { HttpResponse } from '@vben/request';

export namespace ClientApi {
  export interface ClientItem {
    id: number,
    client_id: string;
    os: string;
    hostname: string;
    dpdk_version: string;
    running_instances_pid_nums: number;
    created_time: string;
    alive: boolean;
  }

  export interface InstanceListParams {
    client_id?: string;
  }

  export interface InstanceItem {
    pid: string;
    cmd: string[];
    exe_name: string;
    exe_path: string;
    file_prefix: string;
    instance: number;
    log_path: string;
    status: string;
    start_time: string;
  }

}

export async function getClientListApi() {
  return dpdkRequestClient.get<HttpResponse<ClientApi.ClientItem[]>>(
    '/dashboard/client_list',
  );
}

export async function getInstanceListApi(data: ClientApi.InstanceListParams) {
  return dpdkRequestClient.get<HttpResponse<ClientApi.InstanceItem[]>>(
    '/dashboard/instance_list', { params: data }
  );
}
