import React, { useState, useEffect, type MouseEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslate } from "@tolgee/react";
import { useDispatch, useSelector } from "react-redux";

import PageContainer from "../../page-components/page-container/page-container";
import PrimaryButton from "../../components/primary-button/primary-button";
import TextInput from "../../components/text-input/text-input";

import { handleInputText } from "../../helpers/events.functions";
import { checkEmailStart } from "../../redux/user/user.actions";
import {
    selectIsLoadingData,
    selectLoginEmail,
    selectUserError,
} from "../../redux/user/user.selectors";

import { ERRORS_ENUM, ERRORS_TRANSLATIONS_MAP } from "../../api/user.api";

import commonStyles from "../../styles/common.module.scss";
import styles from "./sign-in.module.scss";
import Spinner from "../../components/spinner/spinner.component";

import KeysImg from "../../assets/login/login1.svg";
import { constantsUrls } from "../../helpers/constants";

const SignIn: React.FC = () => {
    const navigate = useNavigate();
    const { t } = useTranslate();
    const dispatch = useDispatch();
    const loginError = useSelector(selectUserError);
    const loginEmail = useSelector(selectLoginEmail);
    const isLoadingData = useSelector(selectIsLoadingData);
    const [email, setEmail] = useState("");
    const [loginStarted, setLoginStarted] = useState(false);

    useEffect(() => {
        if (
            loginError === ERRORS_ENUM.USER_WITH_EMAIL_NOT_FOUND &&
            loginStarted
        ) {
            navigate(constantsUrls.LandingPage.signUp);
        } else if (!loginError && loginStarted && loginEmail) {
            navigate(constantsUrls.LandingPage.confirm);
        }
    }, [navigate, loginError, loginStarted, loginEmail]);

    const handleSubmit = (event?: MouseEvent | React.KeyboardEvent) => {
        event?.preventDefault();
        if (!email) return;
        setLoginStarted(true);
        dispatch(checkEmailStart(email));
    };

    return (
        <PageContainer>
            <div className={styles.authContainer}>
                <img
                    src={KeysImg}
                    alt="Sign in"
                    className={styles.img}
                />
                <p
                    className={`${commonStyles.basicHeader4} ${styles.authTitle}`}
                >
                    {t("main.signin")}
                </p>
                <div className={styles.authForm}>
                    <TextInput
                        name="email"
                        onChange={handleInputText(setEmail)}
                        onKeyDown={(e) => {
                            if (e?.key === "Enter") {
                                handleSubmit(e);
                            }
                        }}
                        placeholder="E-mail"
                        type="email"
                        value={email}
                    />
                    <p
                        className={`${commonStyles.blueText} ${styles.authLink} ${commonStyles.centeredText}`}
                        onClick={() => navigate(constantsUrls.LandingPage.signUp)}
                    >
                        {t("main.register-question")}
                    </p>
                    {isLoadingData && <Spinner />}
                    {loginError && (
                        <p className={`${commonStyles.redText} ${commonStyles.centeredText}`}>
                            {t(ERRORS_TRANSLATIONS_MAP?.[loginError] ?? loginError)}
                        </p>
                    )}
                </div>
                <div className={styles.bottomButtons}>
                    <PrimaryButton
                        color="violet"
                        onClick={handleSubmit}
                        additionalClasses={styles.authButton}
                    >
                        {t("main.signin")}
                    </PrimaryButton>
                    <PrimaryButton
                        color="grey"
                        gradient={true}
                        onClick={() => navigate(constantsUrls.LandingPage.main)}
                        additionalClasses={styles.authButton}
                    >
                        {t("main.back")}
                    </PrimaryButton>
                </div>
            </div>
        </PageContainer>
    );
};

export default SignIn;
