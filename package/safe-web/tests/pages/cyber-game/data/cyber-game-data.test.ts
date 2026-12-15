import { describe, it, expect } from "vitest";
import {
    CLOUD_DOCUMENTS,
    TRENDSTORE_CIPHER_COLUMNS,
    TRENDSTORE_CIPHER_ROWS,
} from "../../../../src/pages/cyber-game/data/cloud-drive.data";
import { CYBER_EMAILS } from "../../../../src/pages/cyber-game/data/emails.data";
import { CHAT_CHANNELS } from "../../../../src/pages/cyber-game/data/chat-logs.data";
import { SOCIAL_POSTS } from "../../../../src/pages/cyber-game/data/social-dash.data";
import {
    CORPORATE_WHITELIST_IPS,
    FIREWALL_AUTH_LOGS,
    MALICIOUS_FIREWALL_IP,
    buildFirewallLogsCsv,
    generateFirewallAuthLogs,
} from "../../../../src/pages/cyber-game/data/firewall-logs.data";

function decodeCoordinatePath(path: string): string {
    return path
        .split("-")
        .map((coord) => {
            const colLetter = coord.slice(0, 1);
            const rowNumber = Number(coord.slice(1));
            const colIndex = TRENDSTORE_CIPHER_COLUMNS.indexOf(colLetter);
            const row = TRENDSTORE_CIPHER_ROWS.find(
                (entry) => entry.rowNumber === rowNumber
            );
            if (colIndex === -1 || !row) {
                throw new Error(`Invalid cipher coordinate: ${coord}`);
            }
            return row.letters[colIndex];
        })
        .join("");
}

describe("Cyber Game Investigative Data Consistency", () => {
    it("decodes the 4 coordinate paths from the IT Security Onboarding email using the 5x5 grid to SAFE GUARD CYBER VAULT", () => {
        const onboardingEmail = CYBER_EMAILS.find(
            (email) => email.id === "email-it-onboarding"
        );
        expect(onboardingEmail).toBeDefined();

        const wordPaths = (onboardingEmail?.body ?? [])
            .map((line) => line.match(/^Word \d+:\s*([A-E][1-5](?:-[A-E][1-5])+)$/))
            .filter((match): match is RegExpMatchArray => match !== null)
            .map((match) => match[1]);

        expect(wordPaths).toHaveLength(4);
        const decodedPassphrase = wordPaths.map(decodeCoordinatePath).join(" ");
        expect(decodedPassphrase).toBe("SAFE GUARD CYBER VAULT");
    });

    it("contrasts the urgent typosquatted supplier domain eco-packag1ng.com against archived eco-packaging.com invoices", () => {
        const urgentEmail = CYBER_EMAILS.find(
            (email) => email.id === "email-supplier-urgent"
        );
        expect(urgentEmail).toBeDefined();
        expect(urgentEmail?.priority).toBe("urgent");
        expect(urgentEmail?.fromEmail).toBe("billing@eco-packag1ng.com");

        const archivedInvoices = CLOUD_DOCUMENTS.filter(
            (doc) => doc.folderId === "finance"
        );
        expect(archivedInvoices.length).toBeGreaterThanOrEqual(2);

        for (const invoiceDoc of archivedInvoices) {
            const firstBlock = invoiceDoc.pages[0]?.blocks[0];
            expect(firstBlock?.type).toBe("invoiceMeta");
            if (firstBlock?.type === "invoiceMeta") {
                expect(firstBlock.senderEmail).toBe("billing@eco-packaging.com");
                expect(firstBlock.swift).toBe("HDFCINBBXXX");
                expect(firstBlock.accountNumber).toBe("IN22-4501-7782-1090");
            }
        }
    });

    it("includes Exclusion (#CoreDesign_Private) and Impersonation (@Art_Dirrector) evidence in the HR raw chat export", () => {
        const hrChannel = CHAT_CHANNELS.find(
            (channel) => channel.id === "hr-investigation-log"
        );
        expect(hrChannel).toBeDefined();
        expect(hrChannel?.rawExportFilename).toBe("team_chat_export_raw.txt");

        const lines = hrChannel?.rawExportLines ?? [];
        expect(lines.length).toBeGreaterThanOrEqual(110);

        const rawText = lines.join("\n");
        expect(rawText).toContain("@Maja_Design");
        expect(rawText).toContain("#CoreDesign_Private");
        expect(rawText).toContain("@Art_Director");
        expect(rawText).toContain("@Art_Dirrector");
    });

    it("contains the Stage 3 viral disinformation post with CRAP metadata red flags", () => {
        const crisisPost = SOCIAL_POSTS.find((post) => post.isCrisis);
        expect(crisisPost).toBeDefined();
        expect(crisisPost?.unlockStage).toBe(3);
        expect(crisisPost?.author.handle).toBe("@GreenTruthNow_Official");
        expect(crisisPost?.author.verified).toBe(false);
        expect(crisisPost?.author.accountAgeDays).toBe(12);
        expect(crisisPost?.author.followersCount).toBe(14);
        expect(crisisPost?.author.sourcesCited).toBe(false);
        expect(crisisPost?.imageUrl).toBe(
            "/cdn/assets/cyber_game/river-incident.jpg"
        );
    });

    it("deterministically generates firewall logs with exactly ONE successful non-whitelisted login (198.51.100.73)", () => {
        const regenerated = generateFirewallAuthLogs();
        expect(regenerated).toEqual(FIREWALL_AUTH_LOGS);
        expect(FIREWALL_AUTH_LOGS).toHaveLength(200);
        expect(CORPORATE_WHITELIST_IPS).toHaveLength(12);

        const whitelistSet = new Set(CORPORATE_WHITELIST_IPS.map((entry) => entry.ip));
        const nonWhitelistSuccesses = FIREWALL_AUTH_LOGS.filter(
            (entry) => entry.status === "SUCCESS" && !whitelistSet.has(entry.ip)
        );

        expect(nonWhitelistSuccesses).toHaveLength(1);
        expect(nonWhitelistSuccesses[0].ip).toBe(MALICIOUS_FIREWALL_IP);
        expect(nonWhitelistSuccesses[0].ip).toBe("198.51.100.73");
        expect(nonWhitelistSuccesses[0].account).toBe("ceo@trendstore.example");
        expect(nonWhitelistSuccesses[0].action).toContain("DB_EXPORT_START");

        const csv = buildFirewallLogsCsv();
        expect(csv.split("\n")).toHaveLength(201);
    });
});
