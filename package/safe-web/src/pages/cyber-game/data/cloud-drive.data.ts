import type { TCyberGameStage } from "../../../types/cyber-game";
import {
    CORPORATE_WHITELIST_IPS,
    buildCorporateWhitelistTxt,
    buildFirewallLogsCsv,
} from "./firewall-logs.data";

export type TCloudFolderId = "security" | "finance" | "logs" | "emergency";

export interface ICloudFolder {
    id: TCloudFolderId;
    name: string;
    description: string;
    highlightStage?: TCyberGameStage;
}

export interface ICipherGridRow {
    rowNumber: number;
    letters: readonly [string, string, string, string, string];
}

export type TDocBlock =
    | { type: "heading"; text: string }
    | { type: "paragraph"; text: string }
    | { type: "list"; items: string[] }
    | {
          type: "callout";
          variant: "info" | "warning" | "danger";
          title: string;
          text: string;
      }
    | {
          type: "cipherGrid";
          title: string;
          columns: readonly [string, string, string, string, string];
          rows: ICipherGridRow[];
      }
    | {
          type: "invoiceMeta";
          invoiceNumber: string;
          issueDate: string;
          dueDate: string;
          vendorName: string;
          vendorAddress: string;
          senderEmail: string;
          paymentTerms: string;
          swift: string;
          accountNumber: string;
          amount: string;
          status: string;
          notes: string;
      }
    | {
          type: "keyValueTable";
          headers: [string, string];
          rows: [string, string][];
      }
    | { type: "rawText"; content: string }
    | { type: "firewallLogsTable" };

export interface ICloudDocumentPage {
    title: string;
    blocks: TDocBlock[];
}

export interface ICloudDocument {
    id: string;
    folderId: TCloudFolderId;
    title: string;
    filename: string;
    unlockStage: TCyberGameStage;
    highlightStage?: TCyberGameStage;
    summary: string;
    pages: ICloudDocumentPage[];
    downloadFilename?: string;
    downloadContent?: string;
}

export const TRENDSTORE_CIPHER_COLUMNS: readonly [string, string, string, string, string] = [
    "A",
    "B",
    "C",
    "D",
    "E",
];

export const TRENDSTORE_CIPHER_ROWS: ICipherGridRow[] = [
    { rowNumber: 1, letters: ["S", "R", "L", "E", "T"] },
    { rowNumber: 2, letters: ["U", "A", "O", "G", "H"] },
    { rowNumber: 3, letters: ["D", "F", "C", "I", "N"] },
    { rowNumber: 4, letters: ["V", "P", "K", "Y", "B"] },
    { rowNumber: 5, letters: ["W", "M", "X", "Q", "Z"] },
];

export const CLOUD_FOLDERS: ICloudFolder[] = [
    {
        id: "security",
        name: "Security",
        description: "Corporate policies, password standards, and security tables.",
    },
    {
        id: "finance",
        name: "Finance",
        description: "Verified supplier records and archived historical invoices.",
    },
    {
        id: "logs",
        name: "IT Security Logs",
        description: "Network allowlists and exported firewall authentication logs.",
        highlightStage: 5,
    },
    {
        id: "emergency",
        name: "Emergency",
        description: "Critical incident playbooks and ransomware containment legends.",
        highlightStage: 6,
    },
];

export const CLOUD_DOCUMENTS: ICloudDocument[] = [
    {
        id: "security-policy-2026",
        folderId: "security",
        title: "TrendStore Security Policy 2026",
        filename: "TrendStore_Security_Policy_2026.pdf",
        unlockStage: 1,
        summary: "Official corporate security manual covering passphrases, vendor verification, 5x5 cipher grid, and CRAP/Wi-Fi rules.",
        pages: [
            {
                title: "Page 1 — Passphrase Standards & App-Based MFA",
                blocks: [
                    {
                        type: "heading",
                        text: "1. Authentication & High-Entropy Passphrases",
                    },
                    {
                        type: "paragraph",
                        text: "All TrendStore employees must replace default onboarding credentials immediately using a 4-word high-entropy passphrase separated by spaces (minimum 16 characters total). Short passwords or single dictionary words are strictly prohibited.",
                    },
                    {
                        type: "list",
                        items: [
                            "Always combine four distinct, unpredictable words rather than predictable number substitutions (e.g., avoid 'P@ssw0rd123').",
                            "Never reuse corporate passphrases on external or personal services.",
                            "Store recovery codes inside the approved password vault only.",
                        ],
                    },
                    {
                        type: "callout",
                        variant: "warning",
                        title: "Mandatory MFA Rule — No SMS Verification",
                        text: "SMS text codes are vulnerable to SIM-swapping and interception. Multi-Factor Authentication MUST use an authenticator app (TOTP QR / 6-digit rotating code). SMS MFA is permanently disabled across TrendStore.",
                    },
                ],
            },
            {
                title: "Page 2 — Vendor Verification & Anti-Phishing",
                blocks: [
                    {
                        type: "heading",
                        text: "2. Supplier Invoices & Typosquatting Defense",
                    },
                    {
                        type: "paragraph",
                        text: "Business Email Compromise (BEC) attackers routinely spoof trusted overseas suppliers using look-alike domains (typosquatting, such as replacing 'i' with '1' or 'l' with 'I') and artificial urgency.",
                    },
                    {
                        type: "list",
                        items: [
                            "Inspect every character of the sender's email domain against archived Finance records.",
                            "Treat urgent payment deadlines, shipment-halt threats, and sudden bank account / SWIFT changes as high-risk red flags.",
                            "Never authorize a wire transfer to a new IBAN/SWIFT without out-of-band confirmation and comparison against previous archived invoices.",
                        ],
                    },
                    {
                        type: "callout",
                        variant: "info",
                        title: "Verification Checklist",
                        text: "Before approving any vendor payment, open CloudDrive -> Finance and compare Sender Domain, SWIFT code, Bank Account Number, and Payment Terms side by side.",
                    },
                ],
            },
            {
                title: "Page 3 — TrendStore Values Table (5x5 Letter Grid)",
                blocks: [
                    {
                        type: "heading",
                        text: "3. Onboarding Cipher Reference",
                    },
                    {
                        type: "paragraph",
                        text: "Use the coordinate matrix below (Column Letter A–E followed by Row Number 1–5) to decode onboarding passphrase coordinate paths sent by IT Security.",
                    },
                    {
                        type: "cipherGrid",
                        title: "TrendStore Values Table (5x5 Letter Grid)",
                        columns: TRENDSTORE_CIPHER_COLUMNS,
                        rows: TRENDSTORE_CIPHER_ROWS,
                    },
                    {
                        type: "callout",
                        variant: "info",
                        title: "Coordinate Example",
                        text: "Coordinate A1 refers to Column A, Row 1 (letter 'S'). Separate each decoded word with a single space.",
                    },
                ],
            },
            {
                title: "Page 4 — CRAP Test, Public Wi-Fi & Incident Escalation",
                blocks: [
                    {
                        type: "heading",
                        text: "4. Information Verification (CRAP Test)",
                    },
                    {
                        type: "paragraph",
                        text: "When evaluating viral social media claims targeting TrendStore, always verify all four CRAP dimensions before issuing a public statement:",
                    },
                    {
                        type: "list",
                        items: [
                            "Currency: Check when the media or claim was originally published or captured (old recycled photos vs. current events).",
                            "Reliability: Check if evidence, data, or verifiable measurements back up the claim.",
                            "Authority: Inspect account age, verification status, follower count, and institutional credibility.",
                            "Purpose: Determine whether the post aims to inform objectively or provoke outrage/boycotts with sensational language.",
                        ],
                    },
                    {
                        type: "heading",
                        text: "5. Public Wi-Fi & Account Compromise Policy",
                    },
                    {
                        type: "paragraph",
                        text: "Connecting to unencrypted open airport or cafe hotspots without the corporate VPN exposes session cookies and credentials to interception. Any login from outside the Corporate IP Whitelist requires immediate SOC escalation.",
                    },
                ],
            },
        ],
    },
    {
        id: "invoice-greenleaf-2025-1102",
        folderId: "finance",
        title: "GreenLeaf Invoice #INV-2025-1102",
        filename: "Invoice_GreenLeaf_2025_1102.pdf",
        unlockStage: 2,
        summary: "Archived Q4 2025 invoice from GreenLeaf Eco-Packaging Pvt. Ltd. (Mumbai, India) — settled on standard 30-day terms.",
        pages: [
            {
                title: "Archived Supplier Invoice — November 2025",
                blocks: [
                    {
                        type: "invoiceMeta",
                        invoiceNumber: "INV-2025-1102",
                        issueDate: "2025-11-02",
                        dueDate: "2025-12-02",
                        vendorName: "GreenLeaf Eco-Packaging Pvt. Ltd.",
                        vendorAddress: "Plot 44, MIDC Industrial Area, Andheri East, Mumbai 400093, India",
                        senderEmail: "billing@eco-packaging.com",
                        paymentTerms: "Net 30 Days (Standard Commercial Terms)",
                        swift: "HDFCINBBXXX",
                        accountNumber: "IN22-4501-7782-1090",
                        amount: "$14,200.00 USD",
                        status: "PAID — Verified Settled",
                        notes: "Thank you for your continued partnership. Please remit within 30 calendar days to our standard HDFC Bank Mumbai account listed above. For any billing questions, reply to billing@eco-packaging.com.",
                    },
                ],
            },
        ],
    },
    {
        id: "invoice-greenleaf-2026-0419",
        folderId: "finance",
        title: "GreenLeaf Invoice #INV-2026-0419",
        filename: "Invoice_GreenLeaf_2026_0419.pdf",
        unlockStage: 2,
        summary: "Archived Q1 2026 invoice from GreenLeaf Eco-Packaging Pvt. Ltd. — confirms official domain and HDFC bank details.",
        pages: [
            {
                title: "Archived Supplier Invoice — February 2026",
                blocks: [
                    {
                        type: "invoiceMeta",
                        invoiceNumber: "INV-2026-0419",
                        issueDate: "2026-02-19",
                        dueDate: "2026-03-21",
                        vendorName: "GreenLeaf Eco-Packaging Pvt. Ltd.",
                        vendorAddress: "Plot 44, MIDC Industrial Area, Andheri East, Mumbai 400093, India",
                        senderEmail: "billing@eco-packaging.com",
                        paymentTerms: "Net 30 Days (Standard Commercial Terms)",
                        swift: "HDFCINBBXXX",
                        accountNumber: "IN22-4501-7782-1090",
                        amount: "$16,800.00 USD",
                        status: "PAID — Verified Settled",
                        notes: "Routine quarterly shipment of biodegradable garment mailers. Standard 30-day remittance schedule applies; our banking coordinates remain unchanged.",
                    },
                ],
            },
        ],
    },
    {
        id: "corporate-whitelist-ips",
        folderId: "logs",
        title: "Corporate Whitelist IPs",
        filename: "corporate_whitelist_ips.txt",
        unlockStage: 5,
        highlightStage: 5,
        summary: "List of 12 authorized TrendStore corporate IP addresses (192.0.2.10 – 192.0.2.21) permitted for administrative access.",
        downloadFilename: "corporate_whitelist_ips.txt",
        downloadContent: buildCorporateWhitelistTxt(),
        pages: [
            {
                title: "Authorized Corporate Network Allowlist",
                blocks: [
                    {
                        type: "heading",
                        text: "Trusted TrendStore IP Addresses (12 Entries)",
                    },
                    {
                        type: "paragraph",
                        text: "Only connections originating from the 12 corporate gateways and VPN endpoints listed below are authorized for executive or database administration actions.",
                    },
                    {
                        type: "keyValueTable",
                        headers: ["IP Address", "Authorized Network Segment"],
                        rows: CORPORATE_WHITELIST_IPS.map((item) => [item.ip, item.label]),
                    },
                    {
                        type: "rawText",
                        content: buildCorporateWhitelistTxt(),
                    },
                ],
            },
        ],
    },
    {
        id: "firewall-auth-logs",
        folderId: "logs",
        title: "Firewall Auth Logs",
        filename: "firewall_auth_logs.csv",
        unlockStage: 5,
        highlightStage: 5,
        summary: "Raw firewall authentication export (200 events) covering VPN logins, failed credential stuffing bursts, and database actions.",
        downloadFilename: "firewall_auth_logs.csv",
        downloadContent: buildFirewallLogsCsv(),
        pages: [
            {
                title: "Firewall Authentication Audit Export",
                blocks: [
                    {
                        type: "heading",
                        text: "Firewall Authentication Logs (200 Events)",
                    },
                    {
                        type: "paragraph",
                        text: "Filter by status (SUCCESS / FAILED), IP address, or action to isolate any successful non-whitelisted access to ceo@trendstore.example.",
                    },
                    {
                        type: "firewallLogsTable",
                    },
                ],
            },
        ],
    },
    {
        id: "emergency-incident-legend",
        folderId: "emergency",
        title: "Emergency Incident Response Legend",
        filename: "Emergency_Incident_Response_Legend.pdf",
        unlockStage: 1,
        highlightStage: 6,
        summary: "Critical ransomware & containment decoding table mapping emergency codewords to the 16-button response console.",
        pages: [
            {
                title: "Page 1 — Keyword Command Decoding Matrix",
                blocks: [
                    {
                        type: "heading",
                        text: "Emergency Console Keyword Decoding Table",
                    },
                    {
                        type: "paragraph",
                        text: "During an active ransomware or workstation compromise, execute ONLY the authorized commands decoded from the emergency briefing keywords in exact sequence:",
                    },
                    {
                        type: "keyValueTable",
                        headers: ["Codeword", "Authorized Action & Sequence"],
                        rows: [
                            [
                                "\"bridge\"",
                                "DISCONNECT_NETWORK — Step 1: Isolate network immediately before any recovery!",
                            ],
                            [
                                "\"phantom\"",
                                "FORCE_QUIT — Step 2: Terminate malicious process, ignore fake pop-ups!",
                            ],
                            [
                                "\"archive\"",
                                "RESTORE_BACKUPS — Step 3: Restore clean database ONLY after network isolation!",
                            ],
                            [
                                "\"beacon\"",
                                "SEND_CERT_REPORT — Step 4: File incident report to CERT/CSIRT!",
                            ],
                        ],
                    },
                ],
            },
            {
                title: "Page 2 — Golden Rules of Ransomware Containment",
                blocks: [
                    {
                        type: "heading",
                        text: "Critical Containment Safeguards",
                    },
                    {
                        type: "callout",
                        variant: "danger",
                        title: "Golden Rules — Never Violate Execution Order",
                        text: "NEVER click SCAN_AND_FIX (often a disguised malware dropper) or PAY_RANSOM (never negotiate or pay extortionists). NEVER run RESTORE_BACKUPS before DISCONNECT_NETWORK — restoring onto an active infected network re-encrypts clean backups!",
                    },
                    {
                        type: "list",
                        items: [
                            "1. Sever connectivity first (DISCONNECT_NETWORK / codeword 'bridge').",
                            "2. Stop the rogue binary or screen locker (FORCE_QUIT / codeword 'phantom').",
                            "3. Recover verified offline snapshots only after isolation (RESTORE_BACKUPS / codeword 'archive').",
                            "4. Document affected asset, timeline, and containment steps to CERT/CSIRT (SEND_CERT_REPORT / codeword 'beacon').",
                        ],
                    },
                ],
            },
        ],
    },
];
