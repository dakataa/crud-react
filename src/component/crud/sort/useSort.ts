import type { SyntheticEvent } from "react";
import type { ColumnType } from "@crud-react/type/ColumnType.tsx";
import { UseCurrentActionRequest } from "@crud-react/component/crud/CrudLoader.tsx";
import { UseList } from "@crud-react/context/ListContext.tsx";

export type SortDirection = "ASC" | "DESC";

export type SortField = {
    field: string;
    column: ColumnType;
    direction: SortDirection | null;
};

/**
 * Sorting of the current list: the sortable columns with their direction, and
 * functions that request the list sorted differently. Fields are in column order,
 * which is the order the backend applies them in.
 */
export function useSort() {
    const { columns, data, onClick } = UseList();
    const { actionRequest: currentActionRequest } = UseCurrentActionRequest();
    const sort: Record<string, SortDirection | "" | null> = data?.sort ?? {};

    const fields: SortField[] = (columns ?? [])
        .filter((column: ColumnType) => column.sortable && sort[column.field] !== undefined)
        .map((column: ColumnType) => ({
            field: column.field,
            column,
            direction: sort[column.field] || null
        }));

    const activeSort = (): Record<string, string> =>
        Object.fromEntries(
            Object.entries(sort).filter((entry): entry is [string, SortDirection] =>
                Boolean(entry[1])
            )
        );

    const request = (nextSort: Record<string, string>, event?: SyntheticEvent) =>
        onClick?.(
            {
                ...currentActionRequest,
                query: {
                    ...currentActionRequest.query,
                    sort: nextSort
                }
            },
            event
        );

    // An empty direction clears the field. Other fields keep their sorting.
    const set = (field: string, direction: SortDirection | null, event?: SyntheticEvent) =>
        request({ ...activeSort(), [field]: direction ?? "" }, event);

    // ASC -> DESC -> none, as in the column headers.
    const toggle = (field: string, event?: SyntheticEvent) => {
        const direction = sort[field];
        let nextDirection: SortDirection | null = "ASC";
        if (direction === "ASC") {
            nextDirection = "DESC";
        } else if (direction === "DESC") {
            nextDirection = null;
        }

        return set(field, nextDirection, event);
    };

    const clear = (event?: SyntheticEvent) =>
        request(Object.fromEntries(Object.keys(activeSort()).map((field) => [field, ""])), event);

    const activeCount = fields.filter((field) => field.direction !== null).length;

    return { fields, activeCount, set, toggle, clear };
}
