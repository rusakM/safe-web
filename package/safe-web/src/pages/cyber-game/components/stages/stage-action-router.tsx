import type { FC } from "react";
import { useTranslate } from "@tolgee/react";

import type { ICyberGameSessionState } from "../../../../types/cyber-game";
import type { IOsShellActions } from "../os-shell/os-shell";
import Stage1AccountSecurity from "./stage1-account-security";
import Stage2InvoicePanel from "./stage2-invoice-panel";
import Stage3PrModule from "./stage3-pr-module";
import styles from "./stage-action-router.module.scss";

export interface IStageActionRouterProps {
    session: ICyberGameSessionState;
    osActions: IOsShellActions;
    onSessionUpdate: (session: ICyberGameSessionState) => void;
    onStageComplete: (
        session: ICyberGameSessionState,
        bannerMessage: string
    ) => void;
    onForbiddenError?: (error: unknown) => boolean;
}

const StageActionRouter: FC<IStageActionRouterProps> = ({
    session,
    osActions,
    onSessionUpdate,
    onStageComplete,
    onForbiddenError,
}) => {
    const { t } = useTranslate();

    if (session.status === "COMPLETED") {
        return (
            <span
                className={styles.stagePendingBadge}
                data-testid="stage-completed-badge"
            >
                {t(
                    "cyberGame.os.mission.completedBadge",
                    "Shift Complete (17:00)"
                )}
            </span>
        );
    }

    switch (session.currentStage) {
        case 1:
            return (
                <Stage1AccountSecurity
                    session={session}
                    osActions={osActions}
                    onSessionUpdate={onSessionUpdate}
                    onStageComplete={onStageComplete}
                    onForbiddenError={onForbiddenError}
                />
            );
        case 2:
            return (
                <Stage2InvoicePanel
                    osActions={osActions}
                    onSessionUpdate={onSessionUpdate}
                    onStageComplete={onStageComplete}
                    onForbiddenError={onForbiddenError}
                />
            );
        case 3:
            return (
                <Stage3PrModule
                    osActions={osActions}
                    onSessionUpdate={onSessionUpdate}
                    onStageComplete={onStageComplete}
                    onForbiddenError={onForbiddenError}
                />
            );
        case 4:
        case 5:
        case 6:
            return (
                <span
                    className={styles.stagePendingBadge}
                    data-testid={`stage-${session.currentStage}-ready-badge`}
                >
                    {t("cyberGame.stage.label", "Stage")}{" "}
                    {session.currentStage} —{" "}
                    {t(
                        "cyberGame.os.mission.nextStageReady",
                        "Investigation Active"
                    )}
                </span>
            );
    }
};

export default StageActionRouter;
