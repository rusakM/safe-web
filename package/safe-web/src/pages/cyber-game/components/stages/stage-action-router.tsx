import type { FC } from "react";
import { useTranslate } from "@tolgee/react";

import PrimaryButton from "../../../../components/primary-button/primary-button";
import type { ICyberGameSessionState } from "../../../../types/cyber-game";
import type { IOsShellActions } from "../os-shell/os-shell";
import Stage1AccountSecurity from "./stage1-account-security";
import Stage2InvoicePanel from "./stage2-invoice-panel";
import Stage3PrModule from "./stage3-pr-module";
import Stage4HrReport from "./stage4-hr-report";
import Stage5FirewallPanel from "./stage5-firewall-panel";
import styles from "./stage-action-router.module.scss";

export interface IStageActionRouterProps {
    session: ICyberGameSessionState;
    osActions: IOsShellActions;
    onSessionUpdate: (session: ICyberGameSessionState) => void;
    onStageComplete: (
        session: ICyberGameSessionState,
        bannerMessage: string
    ) => void;
    onViewSummary?: () => void;
    onForbiddenError?: (error: unknown) => boolean;
}

const StageActionRouter: FC<IStageActionRouterProps> = ({
    session,
    osActions,
    onSessionUpdate,
    onStageComplete,
    onViewSummary,
    onForbiddenError,
}) => {
    const { t } = useTranslate();

    if (session.status === "COMPLETED") {
        return (
            <div className={styles.completedActions}>
                <span
                    className={styles.stagePendingBadge}
                    data-testid="stage-completed-badge"
                >
                    {t(
                        "cyberGame.os.mission.completedBadge",
                        "Shift Complete (17:00)"
                    )}
                </span>
                {onViewSummary && (
                    <PrimaryButton color="violet" onClick={onViewSummary}>
                        {t(
                            "cyberGame.os.mission.viewSummary",
                            "View Summary"
                        )}
                    </PrimaryButton>
                )}
            </div>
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
            return (
                <Stage4HrReport
                    osActions={osActions}
                    onSessionUpdate={onSessionUpdate}
                    onStageComplete={onStageComplete}
                    onForbiddenError={onForbiddenError}
                />
            );
        case 5:
            return (
                <Stage5FirewallPanel
                    osActions={osActions}
                    onSessionUpdate={onSessionUpdate}
                    onStageComplete={onStageComplete}
                    onForbiddenError={onForbiddenError}
                />
            );
        case 6:
            return (
                <span
                    className={styles.stagePendingBadge}
                    data-testid="stage-6-ready-badge"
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
