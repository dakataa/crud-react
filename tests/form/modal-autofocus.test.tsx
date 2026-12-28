import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Modal from "@crud-react/component/Modal.tsx";
import { Extend } from "@crud-react/component/templating/Template.tsx";
import { Form } from "@crud-react/component/form/Form.tsx";
import Input from "@crud-react/component/form/Input.tsx";
import type { FormViewType } from "@crud-react/type/FormViewType.tsx";

vi.mock("lottie-web", () => ({ default: { loadAnimation: vi.fn() } }));

afterEach(cleanup);

const view = {
    id: "amount",
    name: "amount",
    full_name: "amount",
    type: "text",
    children: {},
    attr: { autoFocus: true }
} as FormViewType;

it("is visible from the start and keeps the focus in its autoFocus field", () => {
    render(
        <Modal>
            <Extend name={"navigation"} />
            <Extend name={"content"}>
                <Form>
                    <Input view={view} />
                </Form>
            </Extend>
        </Modal>
    );

    const modal = document.querySelector(".modal");
    expect(modal?.classList.contains("d-block")).toBe(true);
    expect(modal?.classList.contains("show")).toBe(true);
    expect(document.activeElement).toBe(document.getElementById("amount"));
});
