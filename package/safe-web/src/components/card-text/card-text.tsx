import React, { useEffect, useRef, useState } from "react";
import styles from "./card-text.module.scss";

interface ICardText {
    text: string;
}

const CardText: React.FC<ICardText> = ({ text }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setIsExpanded(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setIsExpanded((prev) => !prev);
        }
    };

    return (
        <div
            ref={ref}
            role="button"
            tabIndex={0}
            aria-expanded={isExpanded}
            className={`${styles.cardContainer}${isExpanded ? ` ${styles.expanded}` : ""}`}
            onClick={() => setIsExpanded((prev) => !prev)}
            onKeyDown={handleKeyDown}
        >
            <p className={styles.text}>{text}</p>
        </div>
    );
};

export default CardText;
