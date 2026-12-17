import type { ComponentType, FC, PropsWithChildren } from "react";
import React, { useEffect, useRef, useState } from "react";
import type { ModalRefType } from "@crud-react/component/Modal.tsx";
import Modal from "@crud-react/component/Modal.tsx";
import Button from "@crud-react/component/Button.tsx";
import { default as LottieAnimation } from "@crud-react/component/LottieAnimation.tsx";
import { Extend } from "@crud-react/component/templating/Template.tsx";

import "@crud-react/assets/style/alert.scss";

type AlertConfigOptionalType = {
    [K in keyof AlertConfigType]?: AlertConfigType[K];
};

type AlertContextType = {
    open: (config: AlertConfigOptionalType) => void;
};

const AlertContext = React.createContext<AlertContextType | undefined>(undefined);

export enum Icon {
    success,
    denied,
    warning,
    info,
    confirm
}

export enum Animation {
    scale = "scale",
    fade = "fade"
}

export enum Size {
    small = "sm",
    default = "auto",
    large = "lg",
    extraLarge = "xl"
}

export type AlertAction = {
    label: string;
    classList?: string[];
};

export type AlertConfigType = {
    title: string;
    text?: string | null;
    icon: Icon | string;
    animation: Animation | string;
    size: Size | string;
    actions?: { [key: string]: AlertAction } | null;
    allowClose?: boolean;
    timeout?: number;
    timeoutProgress?: boolean;
    onResult?: (result: Result) => void;
};

export type Result = {
    [action: string]: boolean;
    isConfirmed: boolean;
    isCancelled: boolean;
    isDenied: boolean;
};

export function UseAlert() {
    const context = React.useContext<AlertContextType | undefined>(AlertContext);
    if (context === undefined) {
        throw new Error("UseAlert must be within AlertProvider");
    }

    return context;
}

type AnimationData = Record<string, unknown>;

export function AlertProvider({ children }: PropsWithChildren) {
    const [alert, setAlert] = useState<AlertConfigType>();
    const [alertKey, setAlertKey] = useState(0);

    const generation = useRef(0);
    const modalRef = useRef<ModalRefType>(undefined);
    const closeTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const [animationData, setAnimationData] = useState<AnimationData | null>(null);

    useEffect(() => {
        return () => {
            clearTimeout(closeTimeout.current);
        };
    }, []);

    const animationFiles = import.meta.glob<{ default: AnimationData }>(
        "@crud-react/assets/images/alert/*"
    );

    const reset = () => {
        clearTimeout(closeTimeout.current);
        setAnimationData(null);
        setAlert(undefined);
    };

    const resetIfCurrent = (closingGeneration: number) => {
        if (generation.current === closingGeneration) {
            reset();
        }
    };

    const open = (config?: AlertConfigOptionalType): void => {
        generation.current += 1;
        clearTimeout(closeTimeout.current);

        const alertConfig = {
            title: "Are you confirm?",
            icon: Icon.info,
            animation: Animation.scale,
            size: Size.default,
            allowClose: false,
            timeoutProgress: false,
            ...(config || {})
        };

        const iconMap = {
            [Icon.success]: "success.json",
            [Icon.denied]: "denied.json",
            [Icon.warning]: "warning.json",
            [Icon.info]: "info.json",
            [Icon.confirm]: "info.json"
        };

        if (Object.hasOwn(iconMap, alertConfig.icon)) {
            const iconPath = iconMap[alertConfig.icon as Icon];
            const iconFilePath = Object.keys(animationFiles)
                .filter((k) => k.endsWith(iconPath))
                .pop();
            if (iconFilePath) {
                animationFiles[iconFilePath]?.().then((module) => {
                    setAnimationData(module.default);
                });
            }
        }

        if (!alertConfig.actions && !alertConfig.timeoutProgress) {
            alertConfig.actions = {
                cancel: {
                    label: "Cancel",
                    classList: ["btn-outline-primary"]
                },
                confirm: {
                    label: "Confirm"
                }
            };
        }

        if (
            alertConfig.timeout !== 0 &&
            (alertConfig.timeoutProgress || (alertConfig.timeout ?? 0) > 0)
        ) {
            const closingGeneration = generation.current;
            closeTimeout.current = setTimeout(() => {
                modalRef.current?.close().finally(() => resetIfCurrent(closingGeneration));
            }, alertConfig.timeout || 5000);
        }

        const openGeneration = generation.current;
        const show = () => {
            if (generation.current !== openGeneration) {
                return;
            }

            setAlertKey(openGeneration);
            setAlert(alertConfig);
        };

        if (modalRef.current?.isOpen()) {
            modalRef.current?.close().finally(show);
        } else {
            show();
        }
    };

    const actionHandler = (action: string) => {
        const result: Result = {
            [action]: true,
            isConfirmed: action === "confirm",
            isCancelled: action === "cancel",
            isDenied: action === "deny"
        };

        const closingGeneration = generation.current;
        alert?.onResult?.(result);
        modalRef.current?.close().then(() => resetIfCurrent(closingGeneration));
    };

    return (
        <AlertContext.Provider value={{ open }}>
            {alert && (
                <Modal
                    key={alertKey}
                    size={alert.size as Size}
                    className={"modal-alert"}
                    animation={alert.animation}
                    open={true}
                    ref={modalRef}>
                    <Extend name={"header"}>
                        {alert.allowClose && (
                            <div className={"modal-header border-0 pb-0"}>
                                <button
                                    type={"button"}
                                    className={"btn-close ms-auto"}
                                    aria-label={"Close"}
                                    onClick={() => actionHandler("close")}
                                />
                            </div>
                        )}
                    </Extend>
                    <Extend name={"footer"} />
                    <Extend name={"content"}>
                        <div className={"d-flex flex-column align-items-center"}>
                            {animationData !== null && (
                                <LottieAnimation
                                    className={"modal-alert-icon"}
                                    animationData={animationData}
                                />
                            )}
                            <h3 className={"modal-alert-title"}>{alert.title}</h3>
                            {!!alert.text?.length && (
                                <p className={"modal-alert-text"}>{alert.text}</p>
                            )}
                            {alert.actions && (
                                <div className={"d-flex justify-content-center align-items-center"}>
                                    {Object.keys(alert.actions).map((action: string) => (
                                        <Button
                                            key={action}
                                            className={
                                                "btn btn-lg mx-2 " +
                                                (
                                                    alert.actions?.[action].classList ?? [
                                                        "btn-primary"
                                                    ]
                                                ).join(" ")
                                            }
                                            onClick={() => actionHandler(action)}>
                                            {(alert.actions?.[action] ?? null)?.label || action}
                                        </Button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </Extend>
                </Modal>
            )}
            {children}
        </AlertContext.Provider>
    );
}

export function WithAlertProvider<P extends object>(Component: ComponentType<P>): FC<P> {
    return (props: P) => {
        return (
            <AlertProvider>
                <Component {...props} />
            </AlertProvider>
        );
    };
}
