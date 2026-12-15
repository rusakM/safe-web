import type { FC } from "react";
import type { TCyberAppId } from "./window-manager";

interface IIconProps {
    size?: number;
    className?: string;
}

interface IAppIconProps extends IIconProps {
    appId: TCyberAppId;
}

export const AppIcon: FC<IAppIconProps> = ({
    appId,
    size = 24,
    className,
}) => {
    switch (appId) {
        case "mailbox":
            return (
                <svg
                    width={size}
                    height={size}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    focusable="false"
                    className={className}
                >
                    <rect x="3" y="5" width="18" height="14" rx="2.2" />
                    <path d="M3.5 7l8.5 6 8.5-6" />
                </svg>
            );
        case "teamchat":
            return (
                <svg
                    width={size}
                    height={size}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    focusable="false"
                    className={className}
                >
                    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h9A2.5 2.5 0 0 1 18 5.5v6A2.5 2.5 0 0 1 15.5 14H9l-4 3v-3.5A2.5 2.5 0 0 1 4 11.5v-6z" />
                    <path d="M18 9h1.5A2.5 2.5 0 0 1 22 11.5v5a2.5 2.5 0 0 1-2.5 2.5H17v2.5L13.5 19H10a2.5 2.5 0 0 1-2.4-1.8" />
                </svg>
            );
        case "socialdash":
            return (
                <svg
                    width={size}
                    height={size}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    focusable="false"
                    className={className}
                >
                    <circle cx="12" cy="12" r="9" />
                    <ellipse cx="12" cy="12" rx="4" ry="9" />
                    <path d="M3.5 9.5h17" />
                    <path d="M3.5 14.5h17" />
                </svg>
            );
        case "clouddrive":
            return (
                <svg
                    width={size}
                    height={size}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    focusable="false"
                    className={className}
                >
                    <path d="M7 18h10.5a3.5 3.5 0 0 0 .4-6.98A5.5 5.5 0 0 0 7.2 9.4 4 4 0 0 0 7 18z" />
                    <path d="M10 13.5h4" />
                </svg>
            );
    }
};

export const StartGridIcon: FC<IIconProps> = ({ size = 16, className }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
        className={className}
    >
        <rect x="3" y="3" width="8" height="8" rx="1.6" />
        <rect x="13" y="3" width="8" height="8" rx="1.6" />
        <rect x="3" y="13" width="8" height="8" rx="1.6" />
        <rect x="13" y="13" width="8" height="8" rx="1.6" />
    </svg>
);

export const MinimizeIcon: FC<IIconProps> = ({ size = 14, className }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        aria-hidden="true"
        focusable="false"
        className={className}
    >
        <path d="M5 12h14" />
    </svg>
);

export const MaximizeIcon: FC<IIconProps> = ({ size = 14, className }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        className={className}
    >
        <rect x="5" y="5" width="14" height="14" rx="1.5" />
    </svg>
);

export const RestoreIcon: FC<IIconProps> = ({ size = 14, className }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        className={className}
    >
        <rect x="4" y="8" width="12" height="12" rx="1.5" />
        <path d="M8 8V5.5A1.5 1.5 0 0 1 9.5 4h9A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H16" />
    </svg>
);

export const CloseIcon: FC<IIconProps> = ({ size = 14, className }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        aria-hidden="true"
        focusable="false"
        className={className}
    >
        <path d="M6 6l12 12" />
        <path d="M18 6L6 18" />
    </svg>
);

export const TileSideBySideIcon: FC<IIconProps> = ({
    size = 15,
    className,
}) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        className={className}
    >
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M12 4v16" />
    </svg>
);

export const ShowDesktopIcon: FC<IIconProps> = ({ size = 15, className }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        className={className}
    >
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <path d="M8 20h8" />
        <path d="M12 17v3" />
    </svg>
);

export const LockIcon: FC<IIconProps> = ({ size = 14, className }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        className={className}
    >
        <rect x="5" y="11" width="14" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
);
