import { dpdkRequestClient } from '#/api/request';

export namespace KnowledgeApi {

  export interface UploadUrlParams {
    filename?: string;
  }

  export interface UploadUrl {
    url: string,
    object_name: string;
  }

  export interface KnowledgePageParams {
    page_index?: number;
    page_size?: number;
  }

  export interface KnowledgePageResponse {
    items: KnowledgeItem[]
    page: number
    page_size: number
    total: number
  }

  export interface KnowledgeItem {
    id: number;
    filename?: string;
    filetype?: string;
    content_type?: string;
    filesize?: string;
    size?: string;
    etag?: string;
    key?: string;
    bucket?: string;
    url?: string;
    create_time?: string;
  }

}

export async function getUploadUrlApi(data: KnowledgeApi.UploadUrlParams) {
  return dpdkRequestClient.post<KnowledgeApi.UploadUrl>(
    '/knowledge/upload', data
  );
}



export async function pageKnowledgeApi(
  params: KnowledgeApi.KnowledgePageParams = {},
) {
  return dpdkRequestClient.get<KnowledgeApi.KnowledgePageResponse>(
    '/knowledge/page',
    {
      params: {
        page_index: 1,
        page_size: 10,
        ...params,
      },
    },
  )
}


export async function deleteKnowledgeApi(file_id: number) {
  return dpdkRequestClient.delete<void>(
    `/knowledge/delete/${file_id}`
  );
}
