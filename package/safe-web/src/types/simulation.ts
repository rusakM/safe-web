export interface ISimulationConfig {
    url: string;
    version?: string;
}

export type TSimulationLoadStatus = "loading" | "ready" | "error";

export interface ISimulationAvailabilityResult {
    available: boolean;
    resolvedUrl: string;
    isCrossOrigin: boolean;
}
