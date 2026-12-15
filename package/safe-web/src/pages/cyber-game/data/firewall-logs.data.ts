export interface IWhitelistIpEntry {
    ip: string;
    label: string;
}

export interface IFirewallLogEntry {
    id: string;
    timestamp: string;
    ip: string;
    account: string;
    status: "FAILED" | "SUCCESS";
    action: string;
    location: string;
}

export const MALICIOUS_FIREWALL_IP = "198.51.100.73";

export const CORPORATE_WHITELIST_IPS: IWhitelistIpEntry[] = [
    { ip: "192.0.2.10", label: "HQ Warsaw — Executive Floor Gateway" },
    { ip: "192.0.2.11", label: "HQ Warsaw — Office VPN Gateway A" },
    { ip: "192.0.2.12", label: "HQ Warsaw — Office VPN Gateway B" },
    { ip: "192.0.2.13", label: "Finance Subnet — Accounting Workstations" },
    { ip: "192.0.2.14", label: "Finance Subnet — ERP Settlement Node" },
    { ip: "192.0.2.15", label: "Design Studio — Creative LAN" },
    { ip: "192.0.2.16", label: "HR & People Ops — Internal VLAN" },
    { ip: "192.0.2.17", label: "Logistics & Supply Chain Terminal" },
    { ip: "192.0.2.18", label: "SOC Monitoring & Incident Bastion" },
    { ip: "192.0.2.19", label: "IT Administration Jump Host" },
    { ip: "192.0.2.20", label: "Customer Support Desk Subnet" },
    { ip: "192.0.2.21", label: "Krakow Branch — Encrypted Tunnel" },
];

const WHITELIST_ACCOUNTS = [
    "ops@trendstore.example",
    "finance@trendstore.example",
    "hr@trendstore.example",
    "it-security@trendstore.example",
    "design-lead@trendstore.example",
    "ceo@trendstore.example",
];

const EXTERNAL_STUFFING_IPS = [
    "203.0.113.14",
    "203.0.113.27",
    "203.0.113.41",
    "203.0.113.58",
    "203.0.113.79",
    "203.0.113.92",
    "203.0.113.105",
    "203.0.113.118",
    "203.0.113.134",
    "203.0.113.149",
    "203.0.113.162",
    "203.0.113.177",
    "203.0.113.191",
    "203.0.113.204",
    "203.0.113.219",
    "198.51.100.12",
    "198.51.100.28",
    "198.51.100.44",
    "198.51.100.61",
    "198.51.100.89",
    "198.51.100.103",
    "198.51.100.117",
    "198.51.100.132",
    "198.51.100.148",
    "198.51.100.165",
];

const EXTERNAL_LOCATIONS = [
    "Tor Exit Relay",
    "Unknown VPS Node",
    "Unverified Cloud Proxy",
    "Anonymous VPN Endpoint",
    "External Relay Host",
];

function padTwo(value: number): string {
    return String(value).padStart(2, "0");
}

function formatUtcTimestamp(totalSecondsFromMidnight: number): string {
    const hours = Math.floor(totalSecondsFromMidnight / 3600);
    const minutes = Math.floor((totalSecondsFromMidnight % 3600) / 60);
    const seconds = totalSecondsFromMidnight % 60;
    return `2026-04-20 ${padTwo(hours)}:${padTwo(minutes)}:${padTwo(seconds)} UTC`;
}

/**
 * Generates a deterministic set of 200 firewall authentication logs for Stage 5 investigation:
 * - 24 legitimate corporate logins from whitelisted IPs (192.0.2.10 - 192.0.2.21)
 * - 175 failed credential-stuffing attempts from external IPs against ceo@trendstore.example
 * - 1 successful unauthorized login from 198.51.100.73 triggering DB_EXPORT_START
 */
export function generateFirewallAuthLogs(): IFirewallLogEntry[] {
    const entries: IFirewallLogEntry[] = [];

    // 24 legitimate corporate logins (08:15:00 -> 14:30:00)
    for (let i = 0; i < 24; i += 1) {
        const whitelistEntry = CORPORATE_WHITELIST_IPS[i % CORPORATE_WHITELIST_IPS.length];
        const account = WHITELIST_ACCOUNTS[i % WHITELIST_ACCOUNTS.length];
        const secondsOffset = 8 * 3600 + 15 * 60 + i * 940;
        entries.push({
            id: `fw-ok-${i + 1}`,
            timestamp: formatUtcTimestamp(secondsOffset),
            ip: whitelistEntry.ip,
            account,
            status: "SUCCESS",
            action: i % 4 === 0 ? "SSO_SESSION_RENEW" : "VPN_AUTH_LOGIN",
            location: whitelistEntry.label,
        });
    }

    // 175 failed credential-stuffing attempts (14:40:00 -> 14:51:40)
    const stuffingStart = 14 * 3600 + 40 * 60;
    for (let i = 0; i < 175; i += 1) {
        const ip = EXTERNAL_STUFFING_IPS[i % EXTERNAL_STUFFING_IPS.length];
        const location = EXTERNAL_LOCATIONS[i % EXTERNAL_LOCATIONS.length];
        const secondsOffset = stuffingStart + i * 4;
        entries.push({
            id: `fw-fail-${i + 1}`,
            timestamp: formatUtcTimestamp(secondsOffset),
            ip,
            account: "ceo@trendstore.example",
            status: "FAILED",
            action: "AUTH_ATTEMPT",
            location,
        });
    }

    // Exactly one successful unauthorized login outside the corporate whitelist
    entries.push({
        id: "fw-breach-1",
        timestamp: formatUtcTimestamp(14 * 3600 + 53 * 60 + 12),
        ip: MALICIOUS_FIREWALL_IP,
        account: "ceo@trendstore.example",
        status: "SUCCESS",
        action: "DB_EXPORT_START (customers_table)",
        location: "Unknown / External Proxy",
    });

    return entries.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

export const FIREWALL_AUTH_LOGS: IFirewallLogEntry[] = generateFirewallAuthLogs();

/**
 * Formats the firewall authentication logs as a downloadable CSV string.
 */
export function buildFirewallLogsCsv(
    logs: IFirewallLogEntry[] = FIREWALL_AUTH_LOGS
): string {
    const header = "timestamp,ip,account,status,action,location";
    const rows = logs.map(
        (entry) =>
            `"${entry.timestamp}","${entry.ip}","${entry.account}","${entry.status}","${entry.action}","${entry.location}"`
    );
    return [header, ...rows].join("\n");
}

/**
 * Formats the trusted corporate whitelist IPs as a downloadable plain-text report.
 */
export function buildCorporateWhitelistTxt(): string {
    const lines = [
        "# TrendStore Corporate Whitelisted IP Addresses",
        "# Updated: 2026-04-15 | Owner: SOC & IT Infrastructure",
        "",
        ...CORPORATE_WHITELIST_IPS.map((item) => `${item.ip}  # ${item.label}`),
    ];
    return lines.join("\n");
}
