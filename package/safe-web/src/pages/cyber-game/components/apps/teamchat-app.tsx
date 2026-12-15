import { useMemo, useState, type FC } from "react";
import { useTranslate } from "@tolgee/react";

import type { TCyberGameStage } from "../../../../types/cyber-game";
import { CHAT_CHANNELS, type IChatChannel } from "../../data/chat-logs.data";
import { downloadTextFile } from "../../utils/download";
import styles from "./teamchat-app.module.scss";

export interface ITeamChatAppProps {
    currentStage: TCyberGameStage;
}

const TeamChatApp: FC<ITeamChatAppProps> = ({ currentStage }) => {
    const { t } = useTranslate();

    const visibleChannels = useMemo<IChatChannel[]>(() => {
        return CHAT_CHANNELS.filter((channel) => channel.unlockStage <= currentStage);
    }, [currentStage]);

    const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState<string>("");

    const activeChannel = useMemo<IChatChannel | null>(() => {
        if (visibleChannels.length === 0) {
            return null;
        }
        return (
            visibleChannels.find((channel) => channel.id === selectedChannelId) ??
            visibleChannels[visibleChannels.length - 1]
        );
    }, [selectedChannelId, visibleChannels]);

    const filteredRawLines = useMemo(() => {
        if (!activeChannel?.rawExportLines) {
            return [];
        }
        const trimmed = searchQuery.trim().toLowerCase();
        return activeChannel.rawExportLines
            .map((line, idx) => ({ lineNumber: idx + 1, text: line }))
            .filter((entry) =>
                trimmed ? entry.text.toLowerCase().includes(trimmed) : true
            );
    }, [activeChannel, searchQuery]);

    if (!activeChannel) {
        return (
            <div className={styles.emptyState}>
                {t("cyberGame.os.teamchat.empty", "No chat channels available.")}
            </div>
        );
    }

    const handleDownloadRawExport = () => {
        if (!activeChannel.rawExportFilename || !activeChannel.rawExportLines) {
            return;
        }
        downloadTextFile(
            activeChannel.rawExportFilename,
            activeChannel.rawExportLines.join("\n")
        );
    };

    return (
        <div className={styles.teamChatApp} data-testid="teamchat-app">
            <aside
                className={styles.channelSidebar}
                aria-label={t("cyberGame.os.teamchat.channels", "Channels")}
            >
                <div className={styles.sidebarHeader}>
                    {t("cyberGame.os.teamchat.channels", "Channels")}
                </div>
                <ul className={styles.channelList}>
                    {visibleChannels.map((channel) => {
                        const isActive = channel.id === activeChannel.id;
                        const isHighlighted = channel.highlightStage === currentStage;
                        return (
                            <li key={channel.id}>
                                <button
                                    type="button"
                                    className={`${styles.channelButton} ${
                                        isActive ? styles.channelButtonActive : ""
                                    }`}
                                    onClick={() => {
                                        setSelectedChannelId(channel.id);
                                        setSearchQuery("");
                                    }}
                                    aria-current={isActive ? "true" : undefined}
                                >
                                    <span>{channel.name}</span>
                                    {isHighlighted && (
                                        <span className={styles.highlightBadge}>
                                            {t("cyberGame.os.teamchat.newBadge", "New")}
                                        </span>
                                    )}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </aside>

            <section className={styles.chatMain}>
                <header className={styles.channelHeader}>
                    <h2 className={styles.channelTitle}>{activeChannel.name}</h2>
                    <p className={styles.channelDesc}>{activeChannel.description}</p>
                </header>

                <div className={styles.messagesList}>
                    {activeChannel.messages.map((message) => (
                        <article key={message.id} className={styles.messageCard}>
                            <div className={styles.messageMeta}>
                                <div className={styles.messageSenderGroup}>
                                    <span className={styles.messageSender}>{message.sender}</span>
                                    <span className={styles.messageRole}>{message.role}</span>
                                </div>
                                <span className={styles.messageTime}>{message.timestamp}</span>
                            </div>
                            <p className={styles.messageText}>{message.text}</p>
                        </article>
                    ))}
                </div>

                {activeChannel.rawExportLines && activeChannel.rawExportFilename && (
                    <div className={styles.rawExportSection}>
                        <div className={styles.rawToolbar}>
                            <input
                                type="search"
                                className={styles.searchInput}
                                value={searchQuery}
                                onChange={(event) => setSearchQuery(event.target.value)}
                                placeholder={t(
                                    "cyberGame.os.teamchat.searchPlaceholder",
                                    "Filter raw log (e.g. @Maja_Design, @Art_Dirrector, #CoreDesign_Private)..."
                                )}
                                aria-label={t(
                                    "cyberGame.os.teamchat.searchLabel",
                                    "Filter raw chat export"
                                )}
                            />
                            <button
                                type="button"
                                className={styles.downloadButton}
                                onClick={handleDownloadRawExport}
                            >
                                {t("cyberGame.os.teamchat.downloadTxt", "Download")}{" "}
                                {activeChannel.rawExportFilename}
                            </button>
                        </div>

                        <div className={styles.rawCountInfo}>
                            {t("cyberGame.os.teamchat.matchingLines", "Showing")}{" "}
                            {filteredRawLines.length} / {activeChannel.rawExportLines.length}{" "}
                            {t("cyberGame.os.teamchat.linesLabel", "lines")}
                        </div>

                        <div className={styles.rawLogBox} role="region" aria-label={activeChannel.rawExportFilename}>
                            {filteredRawLines.length === 0 ? (
                                <div className={styles.emptyState}>
                                    {t(
                                        "cyberGame.os.teamchat.noMatches",
                                        "No log lines match your filter."
                                    )}
                                </div>
                            ) : (
                                filteredRawLines.map((entry) => (
                                    <div key={entry.lineNumber} className={styles.rawLogLine}>
                                        <span className={styles.rawLineNumber}>
                                            {entry.lineNumber}
                                        </span>
                                        <span className={styles.rawLineText}>{entry.text}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
};

export default TeamChatApp;
