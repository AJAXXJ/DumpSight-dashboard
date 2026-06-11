import { dpdkRequestClient } from '#/api/request';
import type { HttpResponse } from '@vben/request';

export namespace StaticsApi {
  export interface StaticsInfo {
    client_nums:number;
    pid_nums:number;
    core_nums:number;
    case_nums:number;
  }
}

export async function getStaticsApi() {
  return dpdkRequestClient.get<HttpResponse<StaticsApi.StaticsInfo>>(
    '/dashboard/dashboard_statics',
  );
}

