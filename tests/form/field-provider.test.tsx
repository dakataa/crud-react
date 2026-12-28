import React from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Form } from "@crud-react/component/form/Form.tsx";
import { FormViewProvider } from "@crud-react/component/crud/form/Form.tsx";
import FormFieldProvider from "@crud-react/component/crud/form/FormFieldProvider.tsx";
import FormGroup from "@crud-react/component/crud/form/FormGroup.tsx";
import FormRest from "@crud-react/component/crud/form/FormRest.tsx";
import type { FormViewType } from "@crud-react/type/FormViewType.tsx";

const field = (name: string) => ({
    type: "text",
    id: `form_${name}`,
    name,
    full_name: `form[${name}]`,
    block_prefixes: ["form", "text"],
    label: name,
    value: `${name} value`,
    children: {}
});

const view = {
    type: "form",
    id: "form",
    name: "form",
    full_name: "form",
    block_prefixes: ["form"],
    children: { title: field("title"), summary: field("summary") }
} as unknown as FormViewType;

const mount = (children: React.ReactNode) =>
    render(
        <Form>
            <FormViewProvider view={view}>{children}</FormViewProvider>
        </Form>
    );

vi.mock("lottie-web", () => ({ default: { loadAnimation: vi.fn() } }));

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

it("provides the named child to its content", async () => {
    const result = mount(
        <FormFieldProvider name={"title"}>
            <div data-testid={"wrapper"}>
                <FormGroup />
            </div>
        </FormFieldProvider>
    );

    const input = (await result.findByRole("textbox")) as HTMLInputElement;

    expect(input.name).toBe("form[title]");
    expect(result.getByTestId("wrapper").contains(input)).toBe(true);
});

it("leaves only the other fields to FormRest", async () => {
    const result = mount(
        <>
            <FormFieldProvider name={"title"}>
                <FormGroup />
            </FormFieldProvider>
            <FormRest />
        </>
    );

    await result.findByDisplayValue("summary value");

    expect(result.getAllByRole("textbox").map((input) => (input as HTMLInputElement).name)).toEqual(
        ["form[title]", "form[summary]"]
    );
});

it("renders nothing for a missing optional child", () => {
    const result = mount(
        <FormFieldProvider name={"missing"} optional>
            <div data-testid={"wrapper"} />
        </FormFieldProvider>
    );

    expect(result.queryByTestId("wrapper")).toBeNull();
});

it("throws for a missing required child", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    expect(() => mount(<FormFieldProvider name={"missing"} />)).toThrow(
        "Missing Form View for FormFieldProvider: missing"
    );
});
