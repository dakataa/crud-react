import type { PropsWithChildren } from "react";
import { FormViewProvider, UseFormView } from "@crud-react/component/crud/form/Form.tsx";

export type FormFieldProviderProps = PropsWithChildren<{
    /** Name of a direct child of the current form view. */
    name: string;

    /**
     * Render nothing when the child is missing instead of throwing.
     *
     * @defaultValue false
     */
    optional?: boolean;
}>;

/**
 * Selects a direct child of the nearest form view by name and provides it to
 * `children`. Use {@link FormViewProvider} to provide a custom view instead.
 *
 * @throws {Error} When the child is missing and `optional` is `false`.
 *
 * @example Hide the field together with its wrapper when the field is missing.
 * ```tsx
 * <FormFieldProvider name="companyNumber" optional>
 *   <div className="col-md-6">
 *     <FormGroup />
 *   </div>
 * </FormFieldProvider>
 * ```
 */
const FormFieldProvider = ({ name, optional = false, children }: FormFieldProviderProps) => {
    const { form } = UseFormView();
    const view = form.children?.[name];

    if (!view) {
        if (optional) {
            return null;
        }

        throw new Error("Missing Form View for FormFieldProvider: " + name);
    }

    return <FormViewProvider view={view}>{children}</FormViewProvider>;
};

export default FormFieldProvider;
