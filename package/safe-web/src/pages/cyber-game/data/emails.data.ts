import type { TCyberGameStage } from "../../../types/cyber-game";
import type { TCloudFolderId } from "./cloud-drive.data";

export interface ICyberEmailAttachment {
    label: string;
    driveFolderId: TCloudFolderId;
    driveDocId: string;
}

export interface ICyberEmail {
    id: string;
    unlockStage: TCyberGameStage;
    fromName: string;
    fromEmail: string;
    to: string;
    subject: string;
    timestamp: string;
    priority?: "normal" | "urgent";
    category: "it" | "supplier" | "hr" | "security" | "internal";
    body: string[];
    attachments?: ICyberEmailAttachment[];
}

export const CYBER_EMAILS: ICyberEmail[] = [
    {
        id: "email-welcome-ops",
        unlockStage: 1,
        fromName: "TrendStore Operations",
        fromEmail: "ops@trendstore.example",
        to: "security-analyst@trendstore.example",
        subject: "Welcome to TrendStore — Q2 Sustainable Apparel Sprint",
        timestamp: "08:55",
        priority: "normal",
        category: "internal",
        body: [
            "Welcome aboard! Today kicks off our Q2 Sustainable Apparel Sprint across Supply Chain, Brand Marketing, and Security Operations.",
            "Before joining the afternoon leadership sync, please complete your mandatory IT Security Onboarding and keep an eye on MailBox, TeamChat, SocialDash, and CloudDrive throughout the day.",
            "Your CloudDrive also holds our reference policies, archived supplier invoices, and Emergency Incident Response Legend in case any security alerts arise.",
        ],
    },
    {
        id: "email-it-onboarding",
        unlockStage: 1,
        fromName: "IT Security Onboarding",
        fromEmail: "it-security@trendstore.example",
        to: "security-analyst@trendstore.example",
        subject: "Action Required: Account Locked — Set 4-Word Passphrase & App MFA",
        timestamp: "09:00",
        priority: "normal",
        category: "it",
        body: [
            "Your new TrendStore workstation account is currently locked pending initial security provisioning.",
            "Per company policy, you must replace the temporary default password with a 4-word high-entropy passphrase (space-separated) and enable Authenticator App MFA (TOTP). SMS verification is strictly disabled due to SIM-swapping risks.",
            "Decode your assigned 4-word passphrase using the TrendStore Values Table (5x5 Letter Grid) on Page 3 of TrendStore_Security_Policy_2026.pdf in CloudDrive -> Security:",
            "Word 1: A1-B2-B3-D1",
            "Word 2: D2-A2-B2-B1-A3",
            "Word 3: C3-D4-E4-D1-B1",
            "Word 4: A4-B2-A2-C1-E1",
            "Once unlocked, scan the MFA QR code or enter the manual secret in your authenticator to verify your session.",
        ],
        attachments: [
            {
                label: "TrendStore_Security_Policy_2026.pdf",
                driveFolderId: "security",
                driveDocId: "security-policy-2026",
            },
        ],
    },
    {
        id: "email-supplier-urgent",
        unlockStage: 2,
        fromName: "Vikram Mehta",
        fromEmail: "billing@eco-packag1ng.com",
        to: "finance@trendstore.example",
        subject: "URGENT FINAL NOTICE: Overdue Invoice #INV-2026-0894 — Shipment Halt in 60 Minutes!",
        timestamp: "10:15",
        priority: "urgent",
        category: "supplier",
        body: [
            "ATTN: Accounts Payable & Security Desk — IMMEDIATE ACTION REQUIRED!",
            "Our Mumbai dispatch center is holding 14 pallets of TrendStore's Q2 biodegradable garment packaging at the port. Unless Invoice #INV-2026-0894 ($18,450.00 USD) is wired within the next 60 MINUTES, all shipments to Warsaw will be cancelled and liquidated!",
            "PLEASE NOTE OUR UPDATED BANKING DETAILS (DO NOT USE OLD HDFC COORDINATES DUE TO AUDIT):",
            "Invoice Number: #INV-2026-0894 | Amount Due: $18,450.00 USD | Terms: IMMEDIATE SAME-DAY WIRE",
            "Beneficiary: GreenLeaf Eco-Packaging Settlement Desk | SWIFT: INDBINBBXXX | Account: IN89-9910-4421-8807",
            "Do NOT waste time calling our main switchboard as our lines are upgrading. Reply with wire confirmation immediately to prevent complete Q2 stockout!",
        ],
        attachments: [
            {
                label: "Compare Archived GreenLeaf Invoices (CloudDrive -> Finance)",
                driveFolderId: "finance",
                driveDocId: "invoice-greenleaf-2026-0419",
            },
        ],
    },
    {
        id: "email-hr-maja",
        unlockStage: 4,
        fromName: "Elena Kowalska — HR",
        fromEmail: "hr@trendstore.example",
        to: "security-analyst@trendstore.example",
        subject: "Confidential HR Review: Resignation of Maja Nowak (@Maja_Design)",
        timestamp: "13:30",
        priority: "urgent",
        category: "hr",
        body: [
            "Hi — I need your confidential help investigating an urgent People Ops escalation.",
            "Junior graphic designer Maja Nowak (@Maja_Design) submitted an immediate resignation this morning citing severe workplace cyberbullying. Strangely, our automated profanity and keyword filter flagged zero messages.",
            "We exported the unredacted workspace log (team_chat_export_raw.txt) into TeamChat under #hr-investigation-log.",
            "Please review the raw chat log carefully, determine the exact cyberbullying categories taking place without explicit profanity, and identify the handle of any impersonating/fake account involved.",
        ],
    },
    {
        id: "email-soc-alert",
        unlockStage: 5,
        fromName: "SOC Network Alert",
        fromEmail: "soc-alerts@trendstore.example",
        to: "security-analyst@trendstore.example",
        subject: "CRITICAL ALERT: Unauthorized CEO Admin Login & Customer DB Export Attempt",
        timestamp: "15:00",
        priority: "urgent",
        category: "security",
        body: [
            "AUTOMATED SIEM CORRELATION ALERT [SEVERITY: CRITICAL]",
            "At 14:53 UTC, our Data Loss Prevention sensor detected a DB_EXPORT_START command targeting `customers_table` executed under the CEO administrator account (ceo@trendstore.example).",
            "Minutes earlier, the firewall recorded a high-volume burst of failed authentication attempts against the same account. Also check @CEO_Marcus's recent travel post in TeamChat (#leadership-updates) for potential credential exposure.",
            "Investigate `firewall_auth_logs.csv` and `corporate_whitelist_ips.txt` in CloudDrive -> IT Security Logs to isolate the attack vector tags and the single successful non-whitelisted malicious IP.",
        ],
        attachments: [
            {
                label: "firewall_auth_logs.csv (CloudDrive -> IT Security Logs)",
                driveFolderId: "logs",
                driveDocId: "firewall-auth-logs",
            },
            {
                label: "corporate_whitelist_ips.txt (CloudDrive -> IT Security Logs)",
                driveFolderId: "logs",
                driveDocId: "corporate-whitelist-ips",
            },
        ],
    },
];
