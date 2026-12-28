import type { ComponentType, FC, ReactNode } from "react";
import React, { useCallback, useEffect, useRef, useState } from "react";
import type { ListType } from "@crud-react/type/ListType.tsx";
import type { ModifyType } from "@crud-react/type/ModifyType.tsx";
import { UseActions } from "@crud-react/context/ActionContext.tsx";
import HttpException from "@crud-react/component/error/HttpException.tsx";
import { CrudRequester } from "@crud-react/Crud.tsx";
import { UseCurrentActionRequest } from "@crud-react/component/crud/CrudLoader.tsx";
import type { ActionRequestType } from "@crud-react/type/ActionRequestType.tsx";
import type { RequestBodyType } from "@dakataa/requester";
import { Method } from "@dakataa/requester";
import { formErrors } from "@crud-react/component/form/formView.ts";

const GetDataContext = React.createContext<GetDataType | null>(null);

const bodyFiles = new WeakMap<Blob, number>();
let nextBodyFileId = 0;

const serializeBody = (body: FormData | string | { [key: string]: any } | undefined) => {
    return JSON.stringify(
        body instanceof FormData ? Array.from(body.entries()) : body,
        (_key, value) => {
            if (value instanceof Blob) {
                if (!bodyFiles.has(value)) {
                    bodyFiles.set(value, ++nextBodyFileId);
                }

                return { fileId: bodyFiles.get(value) };
            }

            return value;
        }
    );
};

export type GetDataType = {
    url: string;
    status: number;
    results: any;
    response?: Response;
    refresh: () => void;
    cancel: () => void;
    /** Subscribes to request failures; returning true consumes the error. Returns cleanup. */
    registerErrorHandler?: (handler: (error: unknown) => boolean) => () => void;
};

export type GetDataProps = {
    loadOnInit?: boolean;
    /** Handles the error locally instead of propagating it to the global handler. */
    onError?: (error: unknown) => void;
    /** Propagates unhandled errors by default; false suppresses them without a callback. */
    throwOnError?: boolean;
    /** Keeps the previous results while a different request loads; false clears them. */
    preserve?: boolean;
};

export type GetDataByActionRequestProps = GetDataProps & {
    /** `null` loads nothing. */
    actionRequest: ActionRequestType | null;
};

export function UseDataProvider(): GetDataType | null {
    return React.useContext<GetDataType | null>(GetDataContext);
}

const GetData = ({
    path,
    method,
    body,
    bodyType,
    loadOnInit = true,
    onError,
    throwOnError = true,
    preserve = true
}: GetDataProps & {
    path: string | null;
    method?: Method;
    body?: FormData | string | { [key: string]: unknown };
    bodyType?: RequestBodyType;
}): GetDataType => {
    const enabled = useRef(loadOnInit);
    const onErrorRef = useRef(onError);
    const errorHandlers = useRef(new Set<(error: unknown) => boolean>());
    const { navigate, externalToInternalPath, internalToExternalPath } = UseActions(false);
    const [results, setResults] = useState<
        { data: ListType | ModifyType; response: Response; request: string } | undefined
    >();

    const loading = useRef<AbortController | null>(null);
    const [refresh, setRefresh] = useState(0);
    const bodyData = serializeBody(body);

    const url = path === null ? null : externalToInternalPath(path);
    const request = JSON.stringify([url, method, bodyType, bodyData]);
    const current =
        url !== null && (preserve || results?.request === request) ? results : undefined;

    const cancel = useCallback(() => {
        loading.current?.abort("canceled");
        loading.current = null;
    }, []);

    const registerErrorHandler = useCallback((handler: (error: unknown) => boolean) => {
        errorHandlers.current.add(handler);

        return () => {
            errorHandlers.current.delete(handler);
        };
    }, []);

    useEffect(() => {
        return () => {
            enabled.current = loadOnInit;
        };
    }, []);

    useEffect(() => {
        onErrorRef.current = onError;
    }, [onError]);

    useEffect(() => {
        if (!enabled.current) {
            enabled.current = true;
            return;
        }

        cancel();

        if (url === null) {
            setResults(undefined);
            return;
        }

        const controller = new AbortController();
        loading.current = controller;

        // Keep the handler tied to this request without reloading when callback identity changes.
        const handleError = onErrorRef.current;

        CrudRequester()
            .fetch({
                url,
                method: method || Method.GET,
                body,
                bodyType,
                signal: controller.signal
            })
            .then(({ data, response }) => {
                if (controller.signal.aborted) {
                    return;
                }

                const primaryStatus = Math.floor(response.status / 100) * 100;

                if (response.redirected && primaryStatus === 200) {
                    const redirectURL = new URL(response.url);
                    const redirectPath =
                        redirectURL.pathname + redirectURL.search + redirectURL.hash;

                    if (redirectPath !== url) {
                        navigate(internalToExternalPath(redirectPath));
                        return;
                    }
                }

                const formView = data?.form?.modify?.view || data?.form?.filter?.view;
                const isValidationResponse =
                    primaryStatus === 400 &&
                    formView &&
                    Object.keys(formErrors(formView)).length > 0;

                if ([400, 500].includes(primaryStatus) && !isValidationResponse) {
                    const detail =
                        typeof data?.detail === "string" ? data.detail : response.statusText;
                    const trace = Array.isArray(data?.trace) ? data.trace : undefined;

                    throw new HttpException(response.status, detail, trace);
                }

                setResults({ data, response, request });
            })
            .catch((error: unknown) => {
                // Check this request's signal: a newer request may already be loading.
                if (controller.signal.aborted) {
                    return;
                }

                const handledLocally = [...errorHandlers.current]
                    .reverse()
                    .some((handler) => handler(error));

                if (handledLocally) {
                    return;
                }

                if (handleError) {
                    handleError(error);
                    return;
                }

                if (throwOnError) {
                    throw error;
                }
            })
            .finally(() => {
                if (loading.current === controller) {
                    loading.current = null;
                }
            });
        return () => {
            controller.abort("canceled");

            if (loading.current === controller) {
                loading.current = null;
            }
        };
    }, [refresh, url, bodyData, bodyType, method, cancel, throwOnError]);

    return {
        url: url ?? "",
        status: current?.response.status || 0,
        results: current?.data,
        response: current?.response,
        refresh: () => {
            setRefresh((value) => value + 1);
        },
        cancel,
        registerErrorHandler
    };
};

const GetDataByAction = ({
    actionRequest,
    loadOnInit = true,
    onError,
    throwOnError = true,
    preserve = true
}: GetDataByActionRequestProps): GetDataType | null => {
    const { generateActionLink } = UseActions();
    const path = actionRequest && generateActionLink(actionRequest);

    return GetData({
        path,
        method: actionRequest?.method,
        body: actionRequest?.body,
        bodyType: actionRequest?.bodyType,
        loadOnInit,
        onError,
        throwOnError,
        preserve
    });
};

const DataProvider = ({ suspense, children }: { children: ReactNode; suspense?: ReactNode }) => {
    const { actionRequest } = UseCurrentActionRequest();
    const { generateActionLink, externalToInternalPath } = UseActions();
    const parentDataProvider = UseDataProvider();
    const url = externalToInternalPath(generateActionLink(actionRequest));

    if (parentDataProvider?.url === url) {
        return children;
    }

    return (
        <RequestDataProvider actionRequest={actionRequest} suspense={suspense}>
            {children}
        </RequestDataProvider>
    );
};

const RequestDataProvider = ({
    actionRequest,
    suspense,
    children
}: {
    actionRequest: ActionRequestType;
    children: ReactNode;
    suspense?: ReactNode;
}) => {
    const data = GetDataByAction({
        actionRequest
    });

    suspense ??= <>Data Loading</>;

    return (
        <DataContextProvider data={data}>
            {suspense && !data?.response ? suspense : children}
        </DataContextProvider>
    );
};

const DataContextProvider = ({
    data,
    children
}: {
    data: GetDataType | null;
    children: ReactNode;
}) => {
    return <GetDataContext.Provider value={data}>{children}</GetDataContext.Provider>;
};

function WithDataProvider<P extends object>(Component: ComponentType<P>): FC<P> {
    return (props: P) => {
        return (
            <DataProvider>
                <Component {...props} />
            </DataProvider>
        );
    };
}

export { DataProvider, DataContextProvider, WithDataProvider, GetData, GetDataByAction };
