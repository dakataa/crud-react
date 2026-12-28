import React from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GetDataType } from "@crud-react/context/GetData.tsx";
import { GetDataByAction } from "@crud-react/context/GetData.tsx";
import type { ActionRequestType } from "@crud-react/type/ActionRequestType.tsx";

const request = vi.hoisted(() => ({ fetch: vi.fn() }));

vi.mock("lottie-web", () => ({ default: {} }));
vi.mock("@crud-react/Crud.tsx", () => ({
    CrudRequester: () => ({ fetch: request.fetch })
}));
vi.mock("@crud-react/context/ActionContext.tsx", () => ({
    UseActions: () => ({
        navigate: vi.fn(),
        generateActionLink: ({ parameters }: ActionRequestType) => `/item/${parameters?.id}`,
        externalToInternalPath: (path: string) => path,
        internalToExternalPath: (path: string) => path
    })
}));

const pending: Record<string, (() => void)[]> = {};
let data: GetDataType | null = null;

const Item = ({
    id,
    ...options
}: {
    id: number | null;
    preserve?: boolean;
    throwOnError?: boolean;
    onError?: (error: unknown) => void;
}) => {
    data = GetDataByAction({
        actionRequest: id ? { action: { entity: "item", name: "view" }, parameters: { id } } : null,
        ...options
    });

    return <output>{data?.results?.name ?? "empty"}</output>;
};

const respond = (url: string) =>
    act(async () => {
        pending[url].shift()?.();
    });
const shown = () => screen.getByRole("status").textContent;

beforeEach(() => {
    request.fetch.mockImplementation(
        ({ url }: { url: string }) =>
            new Promise((resolve) => {
                (pending[url] ??= []).push(() =>
                    resolve({ data: { name: url }, response: { status: 200, redirected: false } })
                );
            })
    );
});

afterEach(() => {
    cleanup();
    request.fetch.mockReset();
    Object.keys(pending).forEach((url) => delete pending[url]);
});

describe("loading data by action", () => {
    it("sends no request until there is an action request", async () => {
        const { rerender } = render(<Item id={null} />);
        expect(request.fetch).not.toHaveBeenCalled();
        expect(shown()).toBe("empty");

        rerender(<Item id={1} />);
        await respond("/item/1");
        expect(shown()).toBe("/item/1");

        rerender(<Item id={null} />);
        expect(shown()).toBe("empty");
        expect(data?.status).toBe(0);
        expect(request.fetch).toHaveBeenCalledTimes(1);
    });

    it("keeps the previous results while a different request loads by default", async () => {
        const { rerender } = render(<Item id={1} />);
        await respond("/item/1");

        rerender(<Item id={2} />);
        expect(shown()).toBe("/item/1");

        await respond("/item/2");
        expect(shown()).toBe("/item/2");
    });

    it("clears the previous results as soon as the request changes without preserve", async () => {
        const { rerender } = render(<Item id={1} preserve={false} />);
        await respond("/item/1");

        rerender(<Item id={2} preserve={false} />);
        expect(shown()).toBe("empty");
        expect(data?.response).toBeUndefined();

        await respond("/item/2");
        expect(shown()).toBe("/item/2");
    });

    it("keeps the results during a refresh without preserve", async () => {
        render(<Item id={1} preserve={false} />);
        await respond("/item/1");

        act(() => data?.refresh());
        await waitFor(() => expect(request.fetch).toHaveBeenCalledTimes(2));
        expect(shown()).toBe("/item/1");
    });

    it.each([403, 404, 500])(
        "leaves the results empty after status %i without throwOnError",
        async (status) => {
            request.fetch.mockResolvedValue({
                data: { name: "Error" },
                response: { status, statusText: "Failed", redirected: false }
            });
            const onError = vi.fn();

            render(<Item id={1} throwOnError={false} onError={onError} />);
            await waitFor(() => expect(request.fetch).toHaveBeenCalledTimes(1));
            await act(async () => {});

            expect(shown()).toBe("empty");
            expect(onError).toHaveBeenCalledTimes(1);
        }
    );

    it("suppresses a network failure without throwOnError", async () => {
        request.fetch.mockRejectedValue(new Error("Offline"));

        render(<Item id={1} throwOnError={false} />);
        await waitFor(() => expect(request.fetch).toHaveBeenCalledTimes(1));
        await act(async () => {});

        expect(shown()).toBe("empty");
    });
});
