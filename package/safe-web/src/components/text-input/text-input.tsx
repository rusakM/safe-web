import React, { type ChangeEvent } from "react";
import styles from "./text-input.module.scss";
import errorStyles from "../../styles/errors.module.scss";

interface ITextInputProps {
    autoComplete?: string;
    disabled?: boolean;
    error?: boolean;
    inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
    maxLength?: number;
    name?: string;
    onChange?: (event?: ChangeEvent<HTMLInputElement>) => void;
    onKeyDown?: (event?: React.KeyboardEvent<HTMLInputElement>) => void;
    pattern?: string;
    placeholder?: string;
    type?: "email" | "password" | "text";
    value?: string;
}

const TextInput: React.FC<ITextInputProps> = ({
    autoComplete,
    disabled = false,
    error,
    inputMode,
    maxLength,
    name,
    onChange,
    onKeyDown,
    pattern,
    placeholder,
    type = "text",
    value,
}) => (
    <input
        type={type}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        pattern={pattern}
        onChange={onChange}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        name={name}
        disabled={disabled}
        value={value}
        className={`${styles.textInput} ${error ? errorStyles.errorInput : ""}`}
    />
);

export default TextInput;
