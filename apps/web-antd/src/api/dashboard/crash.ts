import { dpdkRequestClient } from '#/api/request';

export namespace CrashApi {
  export interface ReportPageParams {
    page_index?: number;
    page_size?: number;
  }

  export interface ReportPageResponse {
    items: ReportSimpleItem[]
    page: number
    page_size: number
    total: number
  }

  export interface ReportSimpleItem {
    id: number
    client_id: string,
    pid: number
    timestamp: number,
    process_time: number,
    analyse_time: number,
    total_time: number
    crash_time: string
    create_time: string
  }

  export interface ReportParams {
    client_id: string,
    pid: number,
    timestamp: number,
  }

  // 调用栈图谱
  export interface GraphNode {
    id: string;
    label: string;
    address: string;
    depth: number;
    thread_id: string;
    type: string;
    is_crash: boolean;
  }

  export interface GraphEdge {
    source: string;
    target: string;
    thread_id: string;
  }

  export interface GraphSpec {
    nodes: GraphNode[];
    edges: GraphEdge[];
  }

  // 时间线
  export interface TimelineEvent {
    order: number;
    tid: string;
    func: string;
    address: string;
    is_crash: boolean;
  }

  export interface TimelineThread {
    tid: string;
    label: string;
    is_crash_thread: boolean;
  }

  export interface TimelineSpec {
    threads: TimelineThread[];
    events: TimelineEvent[];
  }

  // ── 崩溃快照 ───────────────────────────────────────────
  export interface CrashAnalysis {
    crash_layer: string;
    crash_type: string;
    dpdk_subsystems: string[];
    pattern: string;
    pattern_desc: string;
    shared_libs_missing: string[];
    suspect_function: string;
  }

  export interface CrashPoint {
    address: string | null;
    file: string;
    function: string;
    layer: string;
    line: string;
  }

  export interface FaultRegion {
    end: string;
    name: string;
    start: string;
    type: string;
  }

  export interface FaultInfo {
    address: string;
    is_near_null: boolean;
    region: FaultRegion;
  }

  export interface Register {
    name: string;
    note: string | null;
    value: string;
  }

  export interface SignalInfo {
    code: number;
    description: string;
    name: string;
  }

  export interface StackMemoryEntry {
    note: string | null;
    offset: string;
    value: string;
  }

  export interface StackMemory {
    rbp: StackMemoryEntry[];
    rsp: StackMemoryEntry[];
  }

  export interface AbnormalThread {
    bt_top: string;
    lwp: string;
    role: string;
  }

  export interface ThreadContext {
    abnormal: AbnormalThread[];
    crashed_lwp: string;
    idle: number;
    total: number;
  }

  export interface CrashSnapshot {
    crash_analysis: CrashAnalysis;
    crash_point: CrashPoint;
    fault: FaultInfo;
    registers: Register[];
    signal: SignalInfo;
    stack_memory: StackMemory;
    thread_context: ThreadContext;
  }

  // ── 响应体（requestClient 已自动解包 {code,data,message}，泛型传入的是 data 类型） ──
  export interface ReportResponse {
    analyse_time: number;
    process_time: number;
    total_time: number;
    crash_snapshot: CrashSnapshot;
    crash_time: string;
    graph_spec: GraphSpec;
    report: string;
    timeline_spec: TimelineSpec;
  }
}

export async function getCrashReportListApi(
  params: CrashApi.ReportPageParams = {},
) {
  return dpdkRequestClient.get<CrashApi.ReportPageResponse>(
    '/dashboard/report_list',
    {
      params: {
        page_index: 1,
        page_size: 10,
        ...params,
      },
    },
  )
}

export async function getCrashReportApi(params: CrashApi.ReportParams) {
  return dpdkRequestClient.get<CrashApi.ReportResponse>(
    '/dashboard/render_report',
    {
      params
    },
  )
}
