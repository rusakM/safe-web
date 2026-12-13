import { describe, it, expect, vi, afterEach } from "vitest";
import {
    buildCacheBustedUrl,
    isCrossOriginUrl,
    resolveAndVerifySimulation,
} from "../../src/helpers/simulation.functions";

function createMockResponse(
    body: string,
    init: { status?: number; headers?: Record<string, string> } = {}
): Response {
    const status = init.status ?? 200;
    const headers = new Headers(init.headers ?? {});
    return {
        ok: status >= 200 && status < 300,
        status,
        headers,
        text: async () => body,
        json: async () => JSON.parse(body) as unknown,
    } as unknown as Response;
}

describe("simulation.functions", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    describe("buildCacheBustedUrl", () => {
        it("should append ?v= when base URL has no query parameters", () => {
            expect(buildCacheBustedUrl("/simulation/Elena_ILE.html", "1.2.0")).toBe(
                "/simulation/Elena_ILE.html?v=1.2.0"
            );
        });

        it("should append &v= when base URL already contains query parameters", () => {
            expect(
                buildCacheBustedUrl("/simulation/Elena_ILE.html?lang=en", "2.0")
            ).toBe("/simulation/Elena_ILE.html?lang=en&v=2.0");
        });

        it("should return base URL unchanged when version is omitted or blank", () => {
            expect(buildCacheBustedUrl("/simulation/Elena_ILE.html")).toBe(
                "/simulation/Elena_ILE.html"
            );
            expect(buildCacheBustedUrl("/simulation/Elena_ILE.html", "   ")).toBe(
                "/simulation/Elena_ILE.html"
            );
        });
    });

    describe("isCrossOriginUrl", () => {
        it("should return false for empty string and same-origin URLs", () => {
            expect(isCrossOriginUrl("")).toBe(false);
            expect(isCrossOriginUrl("/simulation/Elena_ILE.html")).toBe(false);
            expect(
                isCrossOriginUrl(`${window.location.origin}/simulation/Elena_ILE.html`)
            ).toBe(false);
        });

        it("should return true for external cross-origin URLs", () => {
            expect(isCrossOriginUrl("https://partner.example.org/Elena_ILE.html")).toBe(
                true
            );
        });
    });

    describe("resolveAndVerifySimulation", () => {
        it("should return available same-origin URL with ETag cache-buster on happy path", async () => {
            const fetchMock = vi
                .fn<typeof fetch>()
                .mockResolvedValueOnce(createMockResponse("Not Found", { status: 404 }))
                .mockResolvedValueOnce(
                    createMockResponse("<html><body>Simulation</body></html>", {
                        status: 200,
                        headers: {
                            "content-type": "text/html; charset=utf-8",
                            etag: '"abc-123"',
                        },
                    })
                );
            vi.stubGlobal("fetch", fetchMock);

            const result = await resolveAndVerifySimulation();

            expect(result).toEqual({
                available: true,
                resolvedUrl: "/simulation/Elena_ILE.html?v=abc-123",
                isCrossOrigin: false,
            });
        });

        it("should fall back to Last-Modified header when ETag is absent", async () => {
            const lastModified = "Wed, 13 Dec 2026 12:00:00 GMT";
            const fetchMock = vi
                .fn<typeof fetch>()
                .mockResolvedValueOnce(createMockResponse("Not Found", { status: 404 }))
                .mockResolvedValueOnce(
                    createMockResponse("<html><body>Simulation</body></html>", {
                        status: 200,
                        headers: {
                            "content-type": "text/html",
                            "last-modified": lastModified,
                        },
                    })
                );
            vi.stubGlobal("fetch", fetchMock);

            const result = await resolveAndVerifySimulation();

            expect(result.available).toBe(true);
            expect(result.isCrossOrigin).toBe(false);
            expect(result.resolvedUrl).toBe(
                `/simulation/Elena_ILE.html?v=${encodeURIComponent(lastModified)}`
            );
        });

        it("should use URL and version from simulation-config.json when provided", async () => {
            const fetchMock = vi
                .fn<typeof fetch>()
                .mockResolvedValueOnce(
                    createMockResponse(
                        JSON.stringify({
                            url: "/simulation/Elena_v2.html",
                            version: "2026.12",
                        }),
                        {
                            status: 200,
                            headers: { "content-type": "application/json" },
                        }
                    )
                )
                .mockResolvedValueOnce(
                    createMockResponse("<html><body>Simulation v2</body></html>", {
                        status: 200,
                        headers: { "content-type": "text/html" },
                    })
                );
            vi.stubGlobal("fetch", fetchMock);

            const result = await resolveAndVerifySimulation();

            expect(result).toEqual({
                available: true,
                resolvedUrl: "/simulation/Elena_v2.html?v=2026.12",
                isCrossOrigin: false,
            });
            expect(fetchMock).toHaveBeenNthCalledWith(
                2,
                "/simulation/Elena_v2.html",
                expect.objectContaining({ method: "GET", cache: "no-store" })
            );
        });

        it("should return available: false when simulation HTML responds with 404", async () => {
            const fetchMock = vi
                .fn<typeof fetch>()
                .mockResolvedValueOnce(createMockResponse("Not Found", { status: 404 }))
                .mockResolvedValueOnce(createMockResponse("Not Found", { status: 404 }));
            vi.stubGlobal("fetch", fetchMock);

            const result = await resolveAndVerifySimulation();

            expect(result).toEqual({
                available: false,
                resolvedUrl: "",
                isCrossOrigin: false,
            });
        });

        it("should return available: false when server returns SPA fallback containing <div id=\"root\">", async () => {
            const fetchMock = vi
                .fn<typeof fetch>()
                .mockResolvedValueOnce(createMockResponse("Not Found", { status: 404 }))
                .mockResolvedValueOnce(
                    createMockResponse(
                        '<!doctype html><html><body><div id="root"></div></body></html>',
                        {
                            status: 200,
                            headers: { "content-type": "text/html" },
                        }
                    )
                );
            vi.stubGlobal("fetch", fetchMock);

            const result = await resolveAndVerifySimulation();

            expect(result).toEqual({
                available: false,
                resolvedUrl: "",
                isCrossOrigin: false,
            });
        });

        it("should return cross-origin URL without fetching HTML when simulation-config.json points externally", async () => {
            const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
                createMockResponse(
                    JSON.stringify({
                        url: "https://partner.example.com/elena.html",
                        version: "3.1",
                    }),
                    {
                        status: 200,
                        headers: { "content-type": "application/json" },
                    }
                )
            );
            vi.stubGlobal("fetch", fetchMock);

            const result = await resolveAndVerifySimulation();

            expect(result).toEqual({
                available: true,
                resolvedUrl: "https://partner.example.com/elena.html?v=3.1",
                isCrossOrigin: true,
            });
            expect(fetchMock).toHaveBeenCalledTimes(1);
        });

        it("should return available: false on network error", async () => {
            const fetchMock = vi
                .fn<typeof fetch>()
                .mockResolvedValueOnce(createMockResponse("Not Found", { status: 404 }))
                .mockRejectedValueOnce(new Error("Network error"));
            vi.stubGlobal("fetch", fetchMock);

            const result = await resolveAndVerifySimulation();

            expect(result).toEqual({
                available: false,
                resolvedUrl: "",
                isCrossOrigin: false,
            });
        });
    });
});
