import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import Link from "@crud-react/component/Link.tsx";

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    loadingUrls: new Set<string>()
}));

vi.mock("@crud-react/context/ActionContext.tsx", () => ({
    UseActions: () => ({ navigate: mocks.navigate })
}));

vi.mock("@crud-react/context/LoaderContext.tsx", () => ({
    UseDataLoaderIndicator: (url?: string) => ({
        isLoading: !!url && mocks.loadingUrls.has(url)
    })
}));

beforeEach(() => {
    mocks.navigate.mockReset();
    mocks.loadingUrls.clear();
});

afterEach(cleanup);

it("blocks clicks while a request to its address is loading", () => {
    mocks.loadingUrls.add("/buildings");
    render(<Link to={"/buildings"}>Buildings</Link>);

    fireEvent.click(screen.getByText("Buildings"));

    expect(mocks.navigate).not.toHaveBeenCalled();
});

it("navigates once the request to its address has finished", () => {
    const onClick = vi.fn();
    const link = () => (
        <Link to={"/buildings"} onClick={onClick}>
            Buildings
        </Link>
    );

    mocks.loadingUrls.add("/buildings");
    const view = render(link());

    mocks.loadingUrls.delete("/buildings");
    view.rerender(link());

    fireEvent.click(screen.getByText("Buildings"));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(mocks.navigate).toHaveBeenCalledWith("/buildings");
});
