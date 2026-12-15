import { constantsUrls } from "./constants";
import type { ISimulationAvailabilityResult, ISimulationConfig } from "../types/simulation";

/**
 * Returns default simulation configuration, allowing environment overrides
 * (`VITE_APP_SIMULATION_URL` and `VITE_APP_SIMULATION_VERSION`) for external hosting.
 */
export function getDefaultSimulationConfig(): ISimulationConfig {
    const envUrl = import.meta.env?.VITE_APP_SIMULATION_URL;
    const envVersion = import.meta.env?.VITE_APP_SIMULATION_VERSION;

    return {
        url: typeof envUrl === "string" && envUrl.trim().length > 0
            ? envUrl.trim()
            : constantsUrls.Simulation.defaultModule,
        version: typeof envVersion === "string" && envVersion.trim().length > 0
            ? envVersion.trim()
            : undefined,
    };
}

/**
 * Appends a cache-busting query parameter (`v`) to the simulation URL.
 */
export function buildCacheBustedUrl(baseUrl: string, version?: string): string {
    if (!version || !version.trim()) {
        return baseUrl;
    }

    const separator = baseUrl.includes("?") ? "&" : "?";
    return `${baseUrl}${separator}v=${encodeURIComponent(version.trim())}`;
}

/**
 * Checks whether the simulation source points to a different origin than the current SafeWeb host.
 */
export function isCrossOriginUrl(url: string): boolean {
    if (!url) return false;
    if (typeof window === "undefined") {
        return /^https?:\/\//i.test(url);
    }

    try {
        const parsed = new URL(url, window.location.origin);
        return parsed.origin !== window.location.origin;
    } catch {
        return false;
    }
}

/**
 * Attempts to read optional runtime config JSON (`/simulation/simulation-config.json`)
 * so administrators can update version or switch to an external partner URL without rebuilding SafeWeb.
 */
async function fetchRuntimeConfig(signal?: AbortSignal): Promise<Partial<ISimulationConfig> | null> {
    try {
        const res = await fetch(constantsUrls.Simulation.config, {
            method: "GET",
            cache: "no-store",
            signal,
        });
        if (!res.ok) return null;

        const contentType = res.headers.get("content-type") || "";
        if (!contentType.toLowerCase().includes("application/json")) {
            return null;
        }

        const data = (await res.json()) as Partial<ISimulationConfig>;
        if (data && typeof data === "object") {
            return {
                url: typeof data.url === "string" && data.url.trim().length > 0 ? data.url.trim() : undefined,
                version: typeof data.version === "string" && data.version.trim().length > 0 ? data.version.trim() : undefined,
            };
        }
        return null;
    } catch {
        return null;
    }
}

/**
 * Resolves the active simulation URL, verifies availability for same-origin modules
 * (guarding against HTTP errors and SPA index.html fallbacks), and attaches a cache-busting token.
 */
export async function resolveAndVerifySimulation(
    signal?: AbortSignal
): Promise<ISimulationAvailabilityResult> {
    const defaults = getDefaultSimulationConfig();
    const hasEnvOverride = Boolean(
        import.meta.env?.VITE_APP_SIMULATION_URL &&
        String(import.meta.env.VITE_APP_SIMULATION_URL).trim().length > 0
    );

    const runtimeConfig = hasEnvOverride ? null : await fetchRuntimeConfig(signal);
    const targetUrl = runtimeConfig?.url || defaults.url;
    const configuredVersion = runtimeConfig?.version || defaults.version;
    const crossOrigin = isCrossOriginUrl(targetUrl);

    if (crossOrigin) {
        return {
            available: true,
            resolvedUrl: buildCacheBustedUrl(targetUrl, configuredVersion),
            isCrossOrigin: true,
        };
    }

    try {
        const response = await fetch(targetUrl, {
            method: "GET",
            cache: "no-store",
            signal,
        });

        if (!response.ok) {
            return { available: false, resolvedUrl: "", isCrossOrigin: false };
        }

        const contentType = response.headers.get("content-type") || "";
        if (!contentType.toLowerCase().includes("text/html")) {
            return { available: false, resolvedUrl: "", isCrossOrigin: false };
        }

        const html = await response.text();
        // Guard against SPA fallback returning SafeWeb's own index.html instead of the simulation file
        if (html.includes('<div id="root">') || html.includes("/src/main.tsx")) {
            return { available: false, resolvedUrl: "", isCrossOrigin: false };
        }

        const cacheTag =
            configuredVersion ||
            response.headers.get("etag")?.replace(/"/g, "") ||
            response.headers.get("last-modified") ||
            String(Date.now());

        return {
            available: true,
            resolvedUrl: buildCacheBustedUrl(targetUrl, cacheTag),
            isCrossOrigin: false,
        };
    } catch {
        return { available: false, resolvedUrl: "", isCrossOrigin: false };
    }
}
