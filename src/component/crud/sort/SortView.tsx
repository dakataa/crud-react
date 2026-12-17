import type { SortDirection, SortField } from "@crud-react/component/crud/sort/useSort.ts";
import React from "react";
import Dropdown, { DropdownButton, DropdownContent } from "@crud-react/component/Dropdown.tsx";
import ItemLabel from "@crud-react/component/crud/ItemLabel.tsx";
import { useSort } from "@crud-react/component/crud/sort/useSort.ts";
import { default as T, UseTranslate } from "@crud-react/component/Translation.tsx";

const directions: { direction: SortDirection; symbol: string; label: string }[] = [
    { direction: "ASC", symbol: "\u2191", label: "Ascending" },
    { direction: "DESC", symbol: "\u2193", label: "Descending" }
];

/**
 * Dropdown for sorting the list by its sortable columns, for layouts without
 * column headers. Each field can be sorted up or down, or not at all; several
 * fields can be sorted at once.
 */
const SortView = ({ namespace }: { namespace?: string }) => {
    const { fields, activeCount, set, clear } = useSort();
    const translate = UseTranslate();

    if (!fields.length) {
        return null;
    }

    const renderField = ({ field, column, direction: currentDirection }: SortField) => {
        const columnLabel = translate(column.label);

        return (
            <div key={field} className={"d-flex align-items-center gap-3 px-3 py-1"}>
                <span className={"me-auto text-nowrap"}>
                    <ItemLabel column={column} namespace={namespace} />
                </span>
                <div className={"btn-group btn-group-sm"} role={"group"} aria-label={columnLabel}>
                    {directions.map(({ direction, symbol, label }) => {
                        const isActive = currentDirection === direction;
                        const directionLabel = translate(label);

                        return (
                            <button
                                key={direction}
                                type={"button"}
                                className={"btn " + (isActive ? "btn-dark" : "btn-outline-dark")}
                                aria-pressed={isActive}
                                aria-label={columnLabel + ", " + directionLabel}
                                title={directionLabel}
                                onClick={(event) => set(field, isActive ? null : direction, event)}>
                                {symbol}
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    };

    return (
        <div className={"btn-group"}>
            <Dropdown autoClose={"outside"}>
                <DropdownButton className={"btn dropdown-toggle btn-outline-dark"}>
                    <T>Sort</T>
                    {activeCount > 0 && (
                        <span className={"badge rounded-pill text-bg-secondary ms-1"}>
                            {activeCount}
                        </span>
                    )}
                </DropdownButton>
                <DropdownContent position={"end"}>
                    <div className={"sort"}>
                        {fields.map(renderField)}
                        <div className={"dropdown-divider"} />
                        <button
                            type={"button"}
                            className={"dropdown-item"}
                            disabled={activeCount === 0}
                            onClick={(event) => clear(event)}>
                            <T>Clear</T>
                        </button>
                    </div>
                </DropdownContent>
            </Dropdown>
        </div>
    );
};

export default SortView;
