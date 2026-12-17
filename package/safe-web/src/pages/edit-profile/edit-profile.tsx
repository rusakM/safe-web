import React, { type ChangeEvent, useState } from "react";
import { useTranslate } from "@tolgee/react";
import { getName, getCodes } from "country-list";
import { useDispatch, useSelector } from "react-redux";

import { useDeviceType } from "../../helpers/responsiveContainers";
import type { IUserEdit } from "../../types/user";

import PageContainer from "../../page-components/page-container/page-container";
import PrimaryButton from "../../components/primary-button/primary-button";
import TextInput from "../../components/text-input/text-input";
import SelectInput, { type ISelectInputOption } from "../../components/select-input/select-input";
import ToggleSwitch from "../../components/toggle-switch/toggle-switch";
import Popup from "../../components/popup/popup";
import Spinner from "../../components/spinner/spinner.component";

import { userEditStart, disableUserStart } from "../../redux/user/user.actions";
import { selectCurrentUser, selectIsLoadingData } from "../../redux/user/user.selectors";

import DesktopImg from "../../assets/user-edit/information_page_desktop.svg";
import MobileImg from "../../assets/user-edit/information_page_mobile.svg";

import styles from "./edit-profile.module.scss";
import commonStyles from "../../styles/common.module.scss";
import { UserValidators } from "../../helpers/validators.ts/user";
import { formatNewLines } from "../../translations/utils";

type EditableTextField = "firstName" | "lastName";

const isEditableTextField = (fieldName: string): fieldName is EditableTextField =>
    fieldName === "firstName" || fieldName === "lastName";

const EditProfile: React.FC = () => {
    const { t } = useTranslate();
    const { isMobile } = useDeviceType();
    const dispatch = useDispatch();
    const currentUser = useSelector(selectCurrentUser);
    const isLoading = useSelector(selectIsLoadingData);
    const [isProfileEditing, setIsProfileEditing] = useState(false);
    const [editProfileState, setEditProfileState] = useState<IUserEdit>({
        countryCode: currentUser?.countryCode || "",
        firstName: currentUser?.firstName || "",
        lastName: currentUser?.lastName || "",
    });
    const [isPopupVisible, setIsPopupVisible] = useState(false);
    const [validateForm, setValidateForm] = useState({
        countryCode: true,
        firstName: true,
        lastName: true,
    });

    const countriesList: ISelectInputOption[] = getCodes()
        .map((code) => ({
            label: `${getName(code)}`,
            value: code,
        }))
        .sort((a, b) => (getName(a.value) as string).localeCompare(getName(b.value) as string));

    const handleChange = (event?: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        event?.preventDefault();
        if (!isProfileEditing || !event) return;
        const { value, name } = event.target;
        if (!isEditableTextField(name)) return;
        setEditProfileState((prev) => ({
            ...prev,
            [name]: value,
        }));
        setValidateForm((prev) => ({
            ...prev,
            [name]: value !== "" && !UserValidators[name].not(null, "").required().validate(value).error,
        }));
    };

    const handleSelectCountry = (countryCode: string) => {
        setEditProfileState((prev) => ({
            ...prev,
            countryCode,
        }));
        setValidateForm((prev) => ({
            ...prev,
            countryCode: !UserValidators.countryCode.not(null, "").required().validate(countryCode).error,
        }));
    };

    const save = () => {
        for (const validation of Object.values(validateForm)) {
            if (!validation) return;
        }
        dispatch(userEditStart(editProfileState));
        setIsProfileEditing(false);
    };

    return (
        <PageContainer>
            {!isMobile && <div className={styles.violetBackground} />}
            <div className={styles.profileLayout}>
                <div className={styles.illustrationColumn}>
                    <img
                        src={isMobile ? MobileImg : DesktopImg}
                        alt="Edit profile"
                        className={styles.img}
                    />
                </div>
                <div className={styles.formColumn}>
                    <h1 className={`${commonStyles.basicHeader3} ${styles.profileHeader}`}>
                        {t(!isProfileEditing ? "profil.tab.header" : "profil.tab.EditProfile")}
                    </h1>
                    <div className={styles.nameRow}>
                        <div className={styles.fieldGroup}>
                            <p className={styles.label}>{t("profil.tab.data.name")}</p>
                            <TextInput
                                disabled={!isProfileEditing}
                                name="firstName"
                                onChange={handleChange}
                                value={editProfileState.firstName}
                                placeholder={t("profil.tab.data.name")}
                                error={!validateForm.firstName}
                            />
                        </div>
                        <div className={styles.fieldGroup}>
                            <p className={styles.label}>{t("profil.tab.data.surname")}</p>
                            <TextInput
                                disabled={!isProfileEditing}
                                name="lastName"
                                onChange={handleChange}
                                value={editProfileState.lastName}
                                placeholder={t("profil.tab.data.surname")}
                                error={!validateForm.lastName}
                            />
                        </div>
                    </div>
                    <div className={styles.fieldRow}>
                        <p className={styles.label}>{t("profil.tab.data.email")}</p>
                        <TextInput
                            disabled={true}
                            name="email"
                            value={currentUser?.email || ""}
                            placeholder={t("profil.tab.data.email")}
                            type="email"
                        />
                    </div>
                    <div className={styles.fieldRow}>
                        <p className={styles.label}>{t("profil.tab.data.country")}</p>
                        <SelectInput
                            disabled={!isProfileEditing}
                            name="countryCode"
                            value={editProfileState.countryCode}
                            onChange={handleSelectCountry}
                            options={countriesList}
                            placeholder={t("profil.tab.data.country")}
                            error={!validateForm.countryCode}
                        />
                    </div>
                    <div className={styles.switchContainer}>
                        <ToggleSwitch
                            value={isProfileEditing}
                            onToggle={() => setIsProfileEditing(!isProfileEditing)}
                            label={t("profil.tab.EditProfile")}
                        />
                        {isProfileEditing && (
                            <PrimaryButton
                                color="grey"
                                gradient={true}
                                onClick={save}
                                additionalClasses={styles.saveButton}
                            >
                                {t("profile.tab.edit.save.button")}
                            </PrimaryButton>
                        )}
                    </div>
                    <div className={styles.deleteSection}>
                        <PrimaryButton
                            color="red"
                            onClick={() => setIsPopupVisible(true)}
                            additionalClasses={styles.deleteAccountButton}
                        >
                            {t("profile.tab.RemoveAccount.button")}
                        </PrimaryButton>
                    </div>
                </div>
            </div>
            {isLoading && <Spinner />}
            <Popup
                visible={isPopupVisible}
                onClose={() => setIsPopupVisible(false)}
                additionalPopupClasses={styles.deletePopup}
                ariaLabelledBy="delete-account-modal-title"
            >
                <div className={styles.deletePopupContent}>
                    <h2
                        id="delete-account-modal-title"
                        className={`${commonStyles.basicHeader4} ${commonStyles.redText} ${styles.deletePopupTitle}`}
                    >
                        {t("profile.tab.widget.info")}
                    </h2>
                    <p className={styles.deletePopupDescription}>
                        {formatNewLines(t("profile.tab.RemoveAccountInfo"))}
                    </p>
                    <div className={styles.deletePopupActions}>
                        <PrimaryButton
                            color="red"
                            onClick={() => dispatch(disableUserStart())}
                            additionalClasses={styles.deletePopupButton}
                        >
                            {t("main.confirm")}
                        </PrimaryButton>
                        <PrimaryButton
                            color="grey"
                            gradient={true}
                            onClick={() => setIsPopupVisible(false)}
                            additionalClasses={styles.deletePopupButton}
                        >
                            {t("main.cancel")}
                        </PrimaryButton>
                    </div>
                </div>
            </Popup>
        </PageContainer>
    );
};

export default EditProfile;
