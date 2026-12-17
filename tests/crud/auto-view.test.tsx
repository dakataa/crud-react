import type { Config } from "@crud-react/context/ConfigContext.tsx";
import React from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AutoView from "@crud-react/component/crud/AutoView.tsx";
import { ConfigProvider, UseConfig } from "@crud-react/context/ConfigContext.tsx";

vi.mock("@crud-react/component/crud/GridView.tsx", () => ({
    default: ({ className }: { className?: string }) => (
        <div data-testid="grid" className={className} />
    )
}));
vi.mock("@crud-react/component/crud/ListView.tsx", () => ({
    default: ({ itemView }: { itemView?: React.ReactElement }) => (
        <div data-testid="list">{itemView}</div>
    )
}));

// matchMedia for "(max-width: Npx)" queries against a settable window width.
const viewport = vi.hoisted(() => ({
    width: 1024,
    listeners: new Set<() => void>()
}));

const resize = (width: number) =>
    act(() => {
        viewport.width = width;
        viewport.listeners.forEach((listener) => listener());
    });

beforeEach(() => {
    viewport.width = 1024;
    viewport.listeners.clear();
    window.matchMedia = vi.fn((query: string) => {
        const maxWidth = Number(/max-width:\s*([\d.]+)px/.exec(query)?.[1]);

        return {
            get matches() {
                return viewport.width <= maxWidth;
            },
            media: query,
            addEventListener: (_: string, listener: () => void) => viewport.listeners.add(listener),
            removeEventListener: (_: string, listener: () => void) =>
                viewport.listeners.delete(listener)
        } as unknown as MediaQueryList;
    });
});
afterEach(cleanup);

const renderView = (element: React.ReactElement, config: Config = {}) =>
    render(<ConfigProvider config={config}>{element}</ConfigProvider>);

const shownView = (screen: ReturnType<typeof render>) => {
    if (screen.queryByTestId("grid")) {
        return "grid";
    }

    return screen.queryByTestId("list") ? "list" : "none";
};

describe("AutoView", () => {
    it.each([
        { width: 1024, view: "grid" },
        { width: 768, view: "grid" },
        { width: 767, view: "list" },
        { width: 375, view: "list" }
    ])("shows $view at $width px with the default md breakpoint", ({ width, view }) => {
        viewport.width = width;
        const screen = renderView(<AutoView />);

        expect(shownView(screen)).toBe(view);
    });

    it("switches between the table and the list when the width changes", () => {
        const screen = renderView(<AutoView />);
        expect(shownView(screen)).toBe("grid");

        resize(500);
        expect(shownView(screen)).toBe("list");

        resize(900);
        expect(shownView(screen)).toBe("grid");
    });

    it("reads the breakpoint from the config and lets the prop override it", () => {
        viewport.width = 900;
        const fromConfig = renderView(<AutoView />, {
            options: { AutoView: { breakpoint: "lg" } }
        });
        expect(shownView(fromConfig)).toBe("list");
        cleanup();

        const fromProp = renderView(<AutoView breakpoint={800} />, {
            options: { AutoView: { breakpoint: "lg" } }
        });
        expect(shownView(fromProp)).toBe("grid");
    });

    it("always shows the table with a breakpoint of 0", () => {
        viewport.width = 320;
        const screen = renderView(<AutoView breakpoint={0} />);

        expect(shownView(screen)).toBe("grid");
    });

    it("shows the table where matchMedia is not available", () => {
        // @ts-expect-error simulate an environment without matchMedia
        delete window.matchMedia;
        const screen = renderView(<AutoView />);

        expect(shownView(screen)).toBe("grid");
    });

    it("passes the item view to the list and other props to the table", () => {
        const screen = renderView(<AutoView className="custom" itemView={<span>Item</span>} />);
        expect(screen.getByTestId("grid").className).toBe("custom");

        resize(400);
        expect(screen.getByTestId("list").textContent).toBe("Item");
    });
});

describe("ConfigProvider options", () => {
    it("keeps the parent's component options when a nested provider sets other ones", () => {
        let options: Config["options"];
        function Options() {
            options = UseConfig().options;

            return null;
        }

        render(
            <ConfigProvider config={{ options: { GridView: { className: "grid" } } }}>
                <ConfigProvider config={{ options: { AutoView: { breakpoint: "lg" } } }}>
                    <Options />
                </ConfigProvider>
            </ConfigProvider>
        );

        expect(options).toEqual({
            GridView: { className: "grid" },
            AutoView: { breakpoint: "lg" }
        });
    });
});
