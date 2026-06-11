import { dpdkRequestClient } from '#/api/request';

export namespace CaseApi {

  export interface CasePageParams {
    page_index?: number;
    page_size?: number;
  }

  export interface CasePageResponse {
    items: CaseItem[]
    page: number
    page_size: number
    total: number
  }

  export interface CaseItem {
    id?: number;
    case_id?: string;
    crash_function?: string;
    crash_type?: string;
    signal_name?: string;
    description?: string;
    main_path?: string;
    root_cause?: string;
    dpdk_subsystems?: string[];
    missing_libs?: string[];
    repair_steps?: string[];
    anomaly_flags?: string[] | null;
    log_feature?: string | null;
    reference_feature?: string | null;
    create_time?: string;
    update_time?: string;
  }

}

export async function getCaseApi(case_id: number | undefined) {
  return dpdkRequestClient.get<CaseApi.CaseItem>(
    `/case/get/${case_id}`
  );
}


export async function insertCaseApi(data: CaseApi.CaseItem) {
  return dpdkRequestClient.post<void>(
    '/case/insert', data
  )
}

export async function pageCaseApi(
  params: CaseApi.CasePageParams = {},
) {
  return dpdkRequestClient.get<CaseApi.CasePageResponse>(
    '/case/page',
    {
      params: {
        page_index: 1,
        page_size: 10,
        ...params,
      },
    },
  )
}


export async function deleteCaseApi(case_id: number | undefined) {
  return dpdkRequestClient.delete<void>(
    `/case/delete/${case_id}`
  );
}
