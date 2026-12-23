import React, {useEffect, useRef, useState} from "react";
import BaseButtonContent from "./BaseButtonContent.tsx";
import type {ButtonContentProps} from "./BaseButtonContent.tsx";
import {UseActions} from "@crud-react/context/ActionContext.tsx";
import {UseDataLoaderIndicator} from "@crud-react/context/LoaderContext.tsx";

export default ({to, children, onClick, ...props}: {
    to?: string,
} & React.DetailedHTMLProps<React.AnchorHTMLAttributes<HTMLAnchorElement>, HTMLAnchorElement> & ButtonContentProps) => {
    const {navigate} = UseActions();
    const anchorRef = useRef<HTMLAnchorElement>(null);
    const [clicked, setClicked] = useState(false);
    const {isLoading} = UseDataLoaderIndicator(to?.toString());
    const isLoadingRef = useRef(isLoading);
    isLoadingRef.current = isLoading;

    const onClickEvent = (event: Event) => {
        if (isLoadingRef.current) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }

        setClicked(true);

        if (onClick) {
            onClick(event as any);
        }

        if (event.defaultPrevented) {
            return;
        }

        if (!to) {
            return;
        }

        event.preventDefault();
        navigate(to.toString());
    };

    useEffect(() => {
        if (!clicked) {
            return;
        }

        if (!isLoading) {
            setClicked(false);
        }
    }, [isLoading]);

    useEffect(() => {
        const anchor = anchorRef.current;
        anchor?.addEventListener('click', onClickEvent);

        return () => {
            anchor?.removeEventListener('click', onClickEvent);
        };
    }, [to, onClick]);

    const preload = clicked && isLoading;

    return (
        <a ref={anchorRef} href={to} {...props} {...(preload && {"data-preload": true})}>
            <BaseButtonContent preload={preload} {...props}>{children}</BaseButtonContent>
        </a>
    );
}
