import { dpdkRequestClient } from '#/api/request';
import type { HttpResponse } from '@vben/request';

export namespace LogApi {

  export interface LogData {
    summary_data: SummaryData;
    timeseries_data: TimeseriesData;
  }

  export interface SummaryData {
    heap: Record<string, any>;

    lcore: {
      __summary__: LcoreSummary;
    };

    lcore_5s: Record<string, Lcore5sItem> & {
      __summary__: LcoreSummary;
    };

    mempool: Record<string, MempoolItem>;

    ports: Record<string, PortItem>;

    ports_5s: Record<string, Port5sItem>;

    process: ProcessInfo;
  }

  export interface LcoreSummary {
    active_lcore_count: number;
    avg_usage_all_lcores: number;
    hottest_lcore_id: string | null;
    max_usage_all_lcores: number;
  }

  export interface Lcore5sItem {
    busy_cycles: number;
    cycles_ratio: number;
    lcore_id: number;
    total_cycles: number;
    usage_ratio: number;
  }

  export interface MempoolItem {
    cache_pressure: number;
    cache_size: number;
    common_pool_count: number;
    elt_size: number;
    free_ratio: number;
    name: string;
    populated_size: number;
    size: number;
    total_cache_count: number;
  }


  export interface PortItem {
    link: LinkInfo;
    queue: QueueInfo;
    rx: RxInfo;
    tx: TxInfo;
    traffic_pattern: TrafficPattern;
  }

  export interface LinkInfo {
    duplex: string;
    speed: number;
    status: string;
  }

  export interface QueueInfo {
    active_queues: number;
    imbalance_ratio: number;
    max_queue_packets: number;
    q_errors: number[];
    q_ibytes: number[];
    q_ipackets: number[];
    total_packets: number;
  }

  export interface RxInfo {
    avg_pkt_size: number;
    bps: number;
    bytes_delta: number;
    ierrors_delta: number;
    packets_delta: number;
    pps: number;
    rx_nombuf_delta: number;
  }

  export interface TxInfo {
    avg_pkt_size: number;
    bps: number;
    bytes_delta: number;
    oerrors_delta: number;
    packets_delta: number;
    pps: number;
  }

  export interface TrafficPattern {
    broadcast_packets_delta: number;
    broadcast_ratio: number;
    multicast_packets_delta: number;
    multicast_ratio: number;
    rx_errors_delta: number;
    rx_good_packets_delta: number;
    rx_mbuf_alloc_errors_delta: number;
    rx_missed_errors_delta: number;
    tx_errors_delta: number;
    undersize_packets_delta: number;
    undersize_ratio: number;
  }

  export interface Port5sItem {
    link: Partial<LinkInfo>;
    queue: QueueInfo;
    rx: RxInfo;
    tx: TxInfo;
    traffic_pattern: TrafficPattern;
  }

  export interface ProcessInfo {
    is_alive: boolean;
    pid: number;
    sample_count: number;
    timestamp_end: number;
    timestamp_start: number;
    type: string;
    window_seconds: number;
  }

  export interface TimeseriesData {
    errors: {
      rx_ierrors: TimePoint<number>[];
      rx_nombuf: TimePoint<number>[];
    };

    heap: Record<string, TimePoint<number>[]>;

    lcore_usage: Record<string, TimePoint<number>[]>;

    mempool: Record<string, TimePoint<number>[]>;

    queue_distribution: Record<string, TimePoint<number>[]>;

    rx_missed: TimePoint<number>[];

    traffic: TrafficSeries;
  }

  export interface TimePoint<T> {
    timestamp: number;
    value: T;
  }

  export interface TrafficSeries {
    rx_bps: TimePoint<number>[];
    rx_pps: TimePoint<number>[];
    tx_bps: TimePoint<number>[];
    tx_pps: TimePoint<number>[];
  }

  export interface LogParams {
    client_id?: string;
    pid?: string;
    seconds?: number;
  }

}


export async function getLogApi(data: LogApi.LogParams) {
  return dpdkRequestClient.get<HttpResponse<LogApi.LogData>>(
    '/dashboard/instance_timeseries_info', { params: data }
  );
}
