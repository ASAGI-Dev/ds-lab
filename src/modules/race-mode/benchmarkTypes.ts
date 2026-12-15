export type BenchmarkOrder = "sorted" | "random";

export interface BenchmarkRequest {
  readonly runId: number;
  readonly order: BenchmarkOrder;
  readonly sizes: readonly number[];
  readonly lookupCount: number;
}

export interface BenchmarkPoint {
  readonly size: number;
  readonly arraySearchMs: number;
  readonly bstSearchMs: number;
  readonly avlSearchMs: number;
  readonly mapSearchMs: number;
  readonly bstHeight: number;
  readonly avlHeight: number;
}

export type BenchmarkWorkerResponse =
  | {
      readonly type: "progress";
      readonly runId: number;
      readonly completed: number;
      readonly total: number;
      readonly point: BenchmarkPoint;
    }
  | {
      readonly type: "done";
      readonly runId: number;
    };

export const BENCHMARK_SIZES = [1_000, 2_500, 5_000, 10_000, 15_000] as const;
export const BENCHMARK_LOOKUP_COUNT = 500;
