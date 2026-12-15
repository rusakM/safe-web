import { useMemo, useState, type FC } from "react";
import { useTranslate } from "@tolgee/react";

import type { TCyberGameStage } from "../../../../types/cyber-game";
import {
    CLOUD_DOCUMENTS,
    CLOUD_FOLDERS,
    type ICloudDocument,
    type TCloudFolderId,
    type TDocBlock,
} from "../../data/cloud-drive.data";
import { FIREWALL_AUTH_LOGS } from "../../data/firewall-logs.data";
import { downloadTextFile } from "../../utils/download";
import styles from "./clouddrive-app.module.scss";

export interface ICloudDriveAppProps {
    currentStage: TCyberGameStage;
    initialFolderId?: TCloudFolderId;
    initialDocId?: string;
    initialPageIndex?: number;
}

type TFirewallStatusFilter = "ALL" | "SUCCESS" | "FAILED";

const CloudDriveApp: FC<ICloudDriveAppProps> = ({
    currentStage,
    initialFolderId = "security",
    initialDocId,
    initialPageIndex = 0,
}) => {
    const { t } = useTranslate();

    const [selectedFolderId, setSelectedFolderId] =
        useState<TCloudFolderId>(initialFolderId);
    const [selectedDocId, setSelectedDocId] = useState<string | null>(
        initialDocId ?? null
    );
    const [pageIndex, setPageIndex] = useState<number>(initialPageIndex);
    const [logStatusFilter, setLogStatusFilter] =
        useState<TFirewallStatusFilter>("ALL");
    const [logSearchQuery, setLogSearchQuery] = useState<string>("");

    const visibleDocs = useMemo<ICloudDocument[]>(() => {
        return CLOUD_DOCUMENTS.filter((doc) => doc.unlockStage <= currentStage);
    }, [currentStage]);

    const folderDocs = useMemo<ICloudDocument[]>(() => {
        return visibleDocs.filter((doc) => doc.folderId === selectedFolderId);
    }, [selectedFolderId, visibleDocs]);

    const activeDoc = useMemo<ICloudDocument | null>(() => {
        if (folderDocs.length > 0) {
            return (
                folderDocs.find((doc) => doc.id === selectedDocId) ?? folderDocs[0]
            );
        }
        return visibleDocs[0] ?? null;
    }, [folderDocs, selectedDocId, visibleDocs]);

    const totalPages = activeDoc?.pages.length ?? 0;
    const safePageIndex =
        totalPages > 0 ? Math.min(pageIndex, totalPages - 1) : 0;
    const activePage = activeDoc?.pages[safePageIndex] ?? null;

    const filteredLogs = useMemo(() => {
        const query = logSearchQuery.trim().toLowerCase();
        return FIREWALL_AUTH_LOGS.filter((entry) => {
            if (logStatusFilter !== "ALL" && entry.status !== logStatusFilter) {
                return false;
            }
            if (!query) {
                return true;
            }
            return (
                entry.ip.toLowerCase().includes(query) ||
                entry.account.toLowerCase().includes(query) ||
                entry.action.toLowerCase().includes(query) ||
                entry.location.toLowerCase().includes(query) ||
                entry.timestamp.toLowerCase().includes(query)
            );
        });
    }, [logSearchQuery, logStatusFilter]);

    const handleSelectFolder = (folderId: TCloudFolderId) => {
        setSelectedFolderId(folderId);
        const firstDoc = visibleDocs.find((doc) => doc.folderId === folderId);
        setSelectedDocId(firstDoc?.id ?? null);
        setPageIndex(0);
    };

    const handleSelectDoc = (docId: string) => {
        setSelectedDocId(docId);
        setPageIndex(0);
    };

    const renderBlock = (block: TDocBlock, index: number) => {
        const key = `${activeDoc?.id ?? "doc"}-p${safePageIndex}-b${index}`;

        switch (block.type) {
            case "heading":
                return (
                    <h4 key={key} className={styles.blockHeading}>
                        {block.text}
                    </h4>
                );
            case "paragraph":
                return (
                    <p key={key} className={styles.blockParagraph}>
                        {block.text}
                    </p>
                );
            case "list":
                return (
                    <ul key={key} className={styles.blockList}>
                        {block.items.map((item, itemIdx) => (
                            <li key={`${key}-li-${itemIdx}`}>{item}</li>
                        ))}
                    </ul>
                );
            case "callout": {
                const variantClass =
                    block.variant === "danger"
                        ? styles.calloutDanger
                        : block.variant === "warning"
                          ? styles.calloutWarning
                          : "";
                return (
                    <div key={key} className={`${styles.calloutBox} ${variantClass}`}>
                        <span className={styles.calloutTitle}>{block.title}</span>
                        <p className={styles.calloutText}>{block.text}</p>
                    </div>
                );
            }
            case "cipherGrid":
                return (
                    <div key={key} className={styles.cipherSection}>
                        <h5 className={styles.cipherTitle}>{block.title}</h5>
                        <div className={styles.tableScroll}>
                            <table
                                className={styles.cipherTable}
                                aria-label={block.title}
                            >
                                <thead>
                                    <tr>
                                        <th scope="col">#</th>
                                        {block.columns.map((col) => (
                                            <th key={col} scope="col">
                                                {col}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {block.rows.map((row) => (
                                        <tr key={row.rowNumber}>
                                            <th scope="row">{row.rowNumber}</th>
                                            {row.letters.map((letter, colIdx) => (
                                                <td
                                                    key={`${row.rowNumber}-${colIdx}`}
                                                    className={styles.cipherLetterCell}
                                                >
                                                    {letter}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            case "invoiceMeta":
                return (
                    <div key={key} className={styles.invoiceCard}>
                        <div className={styles.invoiceTopRow}>
                            <span className={styles.invoiceNumber}>
                                #{block.invoiceNumber}
                            </span>
                            <span className={styles.invoiceStatus}>{block.status}</span>
                        </div>
                        <div className={styles.invoiceGrid}>
                            <div className={styles.invoiceField}>
                                <span className={styles.invoiceLabel}>
                                    {t("cyberGame.os.clouddrive.vendor", "Vendor")}
                                </span>
                                <span className={styles.invoiceValue}>
                                    {block.vendorName}
                                </span>
                            </div>
                            <div className={styles.invoiceField}>
                                <span className={styles.invoiceLabel}>
                                    {t(
                                        "cyberGame.os.clouddrive.senderEmail",
                                        "Verified Billing Email"
                                    )}
                                </span>
                                <span className={styles.invoiceValueMono}>
                                    {block.senderEmail}
                                </span>
                            </div>
                            <div className={styles.invoiceField}>
                                <span className={styles.invoiceLabel}>
                                    {t(
                                        "cyberGame.os.clouddrive.vendorAddress",
                                        "Registered Address"
                                    )}
                                </span>
                                <span className={styles.invoiceValue}>
                                    {block.vendorAddress}
                                </span>
                            </div>
                            <div className={styles.invoiceField}>
                                <span className={styles.invoiceLabel}>
                                    {t(
                                        "cyberGame.os.clouddrive.paymentTerms",
                                        "Payment Terms"
                                    )}
                                </span>
                                <span className={styles.invoiceValue}>
                                    {block.paymentTerms}
                                </span>
                            </div>
                            <div className={styles.invoiceField}>
                                <span className={styles.invoiceLabel}>
                                    {t("cyberGame.os.clouddrive.swift", "SWIFT / BIC")}
                                </span>
                                <span className={styles.invoiceValueMono}>
                                    {block.swift}
                                </span>
                            </div>
                            <div className={styles.invoiceField}>
                                <span className={styles.invoiceLabel}>
                                    {t(
                                        "cyberGame.os.clouddrive.bankAccount",
                                        "Bank Account"
                                    )}
                                </span>
                                <span className={styles.invoiceValueMono}>
                                    {block.accountNumber}
                                </span>
                            </div>
                            <div className={styles.invoiceField}>
                                <span className={styles.invoiceLabel}>
                                    {t("cyberGame.os.clouddrive.issueDue", "Issue / Due")}
                                </span>
                                <span className={styles.invoiceValue}>
                                    {block.issueDate} / {block.dueDate}
                                </span>
                            </div>
                            <div className={styles.invoiceField}>
                                <span className={styles.invoiceLabel}>
                                    {t("cyberGame.os.clouddrive.amount", "Amount")}
                                </span>
                                <span className={styles.invoiceValue}>
                                    {block.amount}
                                </span>
                            </div>
                        </div>
                        <p className={styles.blockParagraph}>{block.notes}</p>
                    </div>
                );
            case "keyValueTable":
                return (
                    <div key={key} className={styles.tableScroll}>
                        <table className={styles.dataTable}>
                            <thead>
                                <tr>
                                    <th scope="col">{block.headers[0]}</th>
                                    <th scope="col">{block.headers[1]}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {block.rows.map(([colA, colB], rowIdx) => (
                                    <tr key={`${key}-row-${rowIdx}`}>
                                        <td>
                                            <code>{colA}</code>
                                        </td>
                                        <td>{colB}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                );
            case "rawText":
                return (
                    <pre key={key} className={styles.rawTextBlock}>
                        {block.content}
                    </pre>
                );
            case "firewallLogsTable":
                return (
                    <div key={key} className={styles.logsSection}>
                        <div className={styles.logsControls}>
                            <div
                                className={styles.statusFilters}
                                role="group"
                                aria-label={t(
                                    "cyberGame.os.clouddrive.logStatusFilter",
                                    "Filter by auth status"
                                )}
                            >
                                {(["ALL", "SUCCESS", "FAILED"] as const).map(
                                    (statusOption) => (
                                        <button
                                            key={statusOption}
                                            type="button"
                                            className={`${styles.filterButton} ${
                                                logStatusFilter === statusOption
                                                    ? styles.filterButtonActive
                                                    : ""
                                            }`}
                                            onClick={() =>
                                                setLogStatusFilter(statusOption)
                                            }
                                            aria-pressed={logStatusFilter === statusOption}
                                        >
                                            {statusOption}
                                        </button>
                                    )
                                )}
                            </div>
                            <input
                                type="search"
                                className={styles.logsSearchInput}
                                value={logSearchQuery}
                                onChange={(event) =>
                                    setLogSearchQuery(event.target.value)
                                }
                                placeholder={t(
                                    "cyberGame.os.clouddrive.logsSearchPlaceholder",
                                    "Filter by IP, account, action..."
                                )}
                                aria-label={t(
                                    "cyberGame.os.clouddrive.logsSearchLabel",
                                    "Filter firewall logs"
                                )}
                            />
                        </div>

                        <div className={styles.logsCount}>
                            {t("cyberGame.os.clouddrive.showingLogs", "Showing")}{" "}
                            {filteredLogs.length} / {FIREWALL_AUTH_LOGS.length}{" "}
                            {t("cyberGame.os.clouddrive.entriesLabel", "entries")}
                        </div>

                        <div className={styles.logsTableWrapper}>
                            <table
                                className={styles.dataTable}
                                data-testid="firewall-logs-table"
                            >
                                <thead>
                                    <tr>
                                        <th scope="col">
                                            {t("cyberGame.os.clouddrive.colTime", "Timestamp")}
                                        </th>
                                        <th scope="col">
                                            {t("cyberGame.os.clouddrive.colIp", "IP")}
                                        </th>
                                        <th scope="col">
                                            {t("cyberGame.os.clouddrive.colAccount", "Account")}
                                        </th>
                                        <th scope="col">
                                            {t("cyberGame.os.clouddrive.colStatus", "Status")}
                                        </th>
                                        <th scope="col">
                                            {t("cyberGame.os.clouddrive.colAction", "Action")}
                                        </th>
                                        <th scope="col">
                                            {t("cyberGame.os.clouddrive.colLocation", "Location")}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredLogs.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className={styles.emptyState}>
                                                {t(
                                                    "cyberGame.os.clouddrive.noLogsMatch",
                                                    "No firewall log entries match your filter."
                                                )}
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredLogs.map((entry) => (
                                            <tr key={entry.id}>
                                                <td>{entry.timestamp}</td>
                                                <td>
                                                    <code>{entry.ip}</code>
                                                </td>
                                                <td>{entry.account}</td>
                                                <td>
                                                    <span
                                                        className={
                                                            entry.status === "SUCCESS"
                                                                ? styles.statusSuccess
                                                                : styles.statusFailed
                                                        }
                                                    >
                                                        {entry.status}
                                                    </span>
                                                </td>
                                                <td>{entry.action}</td>
                                                <td>{entry.location}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
        }
    };

    return (
        <div className={styles.cloudDriveApp} data-testid="clouddrive-app">
            <aside className={styles.driveSidebar}>
                <div className={styles.sidebarSectionTitle}>
                    {t("cyberGame.os.clouddrive.folders", "Folders")}
                </div>
                <ul className={styles.folderList}>
                    {CLOUD_FOLDERS.map((folder) => {
                        const isActive = folder.id === selectedFolderId;
                        const isHighlighted = folder.highlightStage === currentStage;
                        return (
                            <li key={folder.id}>
                                <button
                                    type="button"
                                    className={`${styles.folderButton} ${
                                        isActive ? styles.folderButtonActive : ""
                                    }`}
                                    onClick={() => handleSelectFolder(folder.id)}
                                    aria-current={isActive ? "true" : undefined}
                                >
                                    <span>{folder.name}</span>
                                    {isHighlighted && (
                                        <span className={styles.alertTag}>
                                            {t("cyberGame.os.clouddrive.priorityTag", "Alert")}
                                        </span>
                                    )}
                                </button>
                            </li>
                        );
                    })}
                </ul>

                <div className={styles.sidebarSectionTitle}>
                    {t("cyberGame.os.clouddrive.files", "Files")}
                </div>
                {folderDocs.length === 0 ? (
                    <div className={styles.emptyState}>
                        {t(
                            "cyberGame.os.clouddrive.emptyFolder",
                            "No unlocked files in this folder yet."
                        )}
                    </div>
                ) : (
                    <ul className={styles.fileList}>
                        {folderDocs.map((doc) => {
                            const isActive = doc.id === activeDoc?.id;
                            return (
                                <li key={doc.id}>
                                    <button
                                        type="button"
                                        className={`${styles.fileButton} ${
                                            isActive ? styles.fileButtonActive : ""
                                        }`}
                                        onClick={() => handleSelectDoc(doc.id)}
                                        aria-current={isActive ? "true" : undefined}
                                    >
                                        <span className={styles.fileTitle}>
                                            {doc.title}
                                        </span>
                                        <span className={styles.fileNameMono}>
                                            {doc.filename}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </aside>

            <section className={styles.viewerPane}>
                {!activeDoc || !activePage ? (
                    <div className={styles.emptyState}>
                        {t(
                            "cyberGame.os.clouddrive.selectDoc",
                            "Select a document to preview."
                        )}
                    </div>
                ) : (
                    <>
                        <header className={styles.docHeader}>
                            <div className={styles.docHeaderTop}>
                                <div>
                                    <h2 className={styles.docTitle}>{activeDoc.title}</h2>
                                    <span className={styles.docMetaName}>
                                        {activeDoc.filename}
                                    </span>
                                </div>
                                {activeDoc.downloadFilename && activeDoc.downloadContent && (
                                    <button
                                        type="button"
                                        className={styles.downloadButton}
                                        onClick={() =>
                                            downloadTextFile(
                                                activeDoc.downloadFilename!,
                                                activeDoc.downloadContent!,
                                                activeDoc.downloadFilename!.endsWith(".csv")
                                                    ? "text/csv;charset=utf-8"
                                                    : "text/plain;charset=utf-8"
                                            )
                                        }
                                    >
                                        {t("cyberGame.os.clouddrive.download", "Download")}{" "}
                                        {activeDoc.downloadFilename}
                                    </button>
                                )}
                            </div>
                            <p className={styles.docSummary}>{activeDoc.summary}</p>
                        </header>

                        <nav
                            className={styles.pageNavBar}
                            aria-label={t(
                                "cyberGame.os.clouddrive.pageNavigation",
                                "Document pages"
                            )}
                        >
                            <button
                                type="button"
                                className={styles.pageNavButton}
                                onClick={() =>
                                    setPageIndex((prev) => Math.max(0, prev - 1))
                                }
                                disabled={safePageIndex === 0}
                            >
                                {t("cyberGame.os.clouddrive.prevPage", "Prev")}
                            </button>
                            <span className={styles.pageIndicator}>
                                {t("cyberGame.os.clouddrive.pageWord", "Page")}{" "}
                                {safePageIndex + 1}{" "}
                                {t("cyberGame.os.clouddrive.ofWord", "of")} {totalPages}
                            </span>
                            <button
                                type="button"
                                className={styles.pageNavButton}
                                onClick={() =>
                                    setPageIndex((prev) =>
                                        Math.min(totalPages - 1, prev + 1)
                                    )
                                }
                                disabled={safePageIndex >= totalPages - 1}
                            >
                                {t("cyberGame.os.clouddrive.nextPage", "Next")}
                            </button>
                        </nav>

                        <article className={styles.pageCard}>
                            <h3 className={styles.pageTitle}>{activePage.title}</h3>
                            {activePage.blocks.map((block, idx) =>
                                renderBlock(block, idx)
                            )}
                        </article>
                    </>
                )}
            </section>
        </div>
    );
};

export default CloudDriveApp;
