import type { ReactNode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import IsActionGranted from "@crud-react/component/crud/IsActionGranted.tsx";
import { DataContextProvider } from "@crud-react/context/GetData.tsx";

vi.mock("@crud-react/context/AlertContext.tsx", () => ({
    UseAlert: () => ({ open: vi.fn() }),
    Icon: { success: "success", denied: "denied" }
}));

afterEach(cleanup);

const renderWithResults = (results: unknown, children: ReactNode) =>
    render(
        <DataContextProvider
            data={{
                url: "/list",
                status: 200,
                results,
                refresh: () => {},
                cancel: () => {}
            }}>
            {children}
        </DataContextProvider>
    );

describe("IsActionGranted", () => {
    it("shows the content when a list response grants the action", () => {
        renderWithResults(
            { action: { list: { name: "list" }, add: { name: "add" } } },
            <IsActionGranted name={"add"}>Add</IsActionGranted>
        );

        expect(screen.getByText("Add")).toBeTruthy();
    });

    it("shows the content when a view response grants the action", () => {
        renderWithResults(
            { action: [{ name: "edit" }] },
            <IsActionGranted name={"edit"}>Edit</IsActionGranted>
        );

        expect(screen.getByText("Edit")).toBeTruthy();
    });

    it("hides the content when the response omits the action", () => {
        renderWithResults(
            { action: { list: { name: "list" } } },
            <IsActionGranted name={"add"}>Add</IsActionGranted>
        );

        expect(screen.queryByText("Add")).toBeNull();
    });

    it("hides the content outside a data provider", () => {
        render(<IsActionGranted name={"add"}>Add</IsActionGranted>);

        expect(screen.queryByText("Add")).toBeNull();
    });
});
