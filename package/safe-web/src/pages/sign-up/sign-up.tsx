import React, { useState, useEffect, type ChangeEvent, type MouseEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslate } from "@tolgee/react";

import Checkbox from "../../components/checkbox/checkbox";
import PageContainer from "../../page-components/page-container/page-container";
import PrimaryButton from "../../components/primary-button/primary-button";
import TextInput from "../../components/text-input/text-input";
import Spinner from "../../components/spinner/spinner.component";

import { downloadFile, handleInputText } from "../../helpers/events.functions";
import { checkEmailStart, signUpStart } from "../../redux/user/user.actions";

import {
    selectIsLoadingData,
    selectLoginEmail,
    selectUserError,
} from "../../redux/user/user.selectors";

import { ERRORS_ENUM } from "../../api/user.api";

import commonStyles from "../../styles/common.module.scss";
import styles from "../sign-in/sign-in.module.scss";
import internalStyles from "./sign-up.module.scss";

import KeysImg from "../../assets/login/login1.svg";
import { constantsUrls } from "../../helpers/constants";
import { UserValidators } from "../../helpers/validators.ts/user";
import { getCurrentLocale } from "../../translations/utils";
import { useDispatch, useSelector } from "react-redux";

const SignUp: React.FC = () => {
    const { t } = useTranslate();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const loginEmail = useSelector(selectLoginEmail);
    const loginError = useSelector(selectUserError);
    const isLoadingData = useSelector(selectIsLoadingData);

    const [email, setEmail] = useState(loginEmail || "");
    const [confirm, setConfirm] = useState(false);
    const [formError, setFormError] = useState({
        confirm: false,
        email: false,
    });
    const [loginStarted, setLoginStarted] = useState(false);

    useEffect(() => {
        if (
            loginError === ERRORS_ENUM.USER_EMAIL_EXIST &&
            loginStarted
        ) {
            dispatch(checkEmailStart(email));
        } else if (!loginError && loginStarted && loginEmail) {
            navigate(constantsUrls.LandingPage.confirm);
        }
    }, [navigate, loginError, loginStarted, loginEmail, email, dispatch]);

    const handleSubmit = async (event?: MouseEvent<HTMLButtonElement>) => {
        event?.preventDefault();

        const validateError = !!(UserValidators.email.validate(email)?.error) || null;
        if (!email || !confirm || validateError) {
            setFormError({
                confirm: !confirm,
                email: validateError ? true : !email
            });
            return;
        }
        setLoginStarted(true);
        dispatch(signUpStart({ email, userInterfaceLanguage: getCurrentLocale() }));
    };

    const handleChange = (event?: ChangeEvent<Element, Element>) => {
        setConfirm((event as ChangeEvent<HTMLInputElement>)?.target?.checked);
        setFormError({
            ...formError,
            confirm: false
        });
    }

    return (
        <PageContainer>
            <div className={styles.authContainer}>
                <img
                    src={KeysImg}
                    alt="Sign up"
                    className={styles.img}
                />
                <p
                    className={`${commonStyles.basicHeader4} ${styles.authTitle}`}
                >
                    {t("main.signup")}
                </p>
                <div className={styles.authForm}>
                    <TextInput
                        name="email"
                        onChange={handleInputText(setEmail, () => setFormError({ ...formError, email: false }))}
                        placeholder="E-mail"
                        type="email"
                        value={email}
                        error={formError.email}
                    />
                    <p
                        className={`${commonStyles.blueText} ${styles.authLink} ${commonStyles.centeredText}`}
                        onClick={() => navigate(constantsUrls.LandingPage.signIn)}
                    >
                        {t("main.login-question")}
                    </p>
                    <Checkbox 
                        checked={confirm}
                        error={formError.confirm}
                        label={<>
                            {t("signup.confirm-regulations")} <span 
                                className={commonStyles.blueText} 
                                title={t("main.regulations")} 
                                onClick={() => downloadFile(constantsUrls.Footer.conditionTerms)}
                            >
                                {t("main.regulations")}
                            </span> {t("main.and")} <span 
                                className={commonStyles.blueText} 
                                title={t("main.privacy-policy")} 
                                onClick={() => downloadFile(constantsUrls.Footer.privacyPolicy)}
                            >
                                {t("main.privacy-policy")}
                            </span>.</>}
                        onChange={handleChange}
                        additionalClasses={internalStyles.checkbox}
                    />
                    { isLoadingData && <Spinner /> }
                </div>
                <div className={styles.bottomButtons}>
                    <PrimaryButton
                        color="violet"
                        onClick={handleSubmit}
                        additionalClasses={styles.authButton}
                    >
                        {t("main.signup")}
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

export default SignUp;
