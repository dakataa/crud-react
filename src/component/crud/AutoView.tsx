import type { HTMLAttributes, ReactElement } from "react";
import type { GridViewType } from "@crud-react/component/crud/GridView.tsx";
import type { Breakpoint } from "@crud-react/helper/MediaQuery.ts";
import React from "react";
import GridView from "@crud-react/component/crud/GridView.tsx";
import ListView from "@crud-react/component/crud/ListView.tsx";
import { UseConfig } from "@crud-react/context/ConfigContext.tsx";
import { resolveBreakpoint, useMediaQuery } from "@crud-react/helper/MediaQuery.ts";

export type AutoViewType = GridViewType &
    HTMLAttributes<HTMLDivElement> & {
        // Width from which the table is shown. Overrides config.options.AutoView.
        breakpoint?: Breakpoint | number;
        // Passed to ListView, which is shown below the breakpoint.
        itemView?: ReactElement;
        emptyView?: ReactElement | null;
    };

const defaultBreakpoint: Breakpoint = "md";

/**
 * Shows the list as a table (GridView) from the breakpoint up and as a list of
 * items (ListView) below it. Only one of them is rendered at a time.
 */
const AutoView = ({ breakpoint, itemView, emptyView, ...gridViewProps }: AutoViewType) => {
    const { options } = UseConfig();
    const minWidth = resolveBreakpoint(
        breakpoint ?? options?.AutoView?.breakpoint ?? defaultBreakpoint
    );

    // Below the breakpoint, not from it: Bootstrap breakpoints start at their width.
    const compactQuery = minWidth > 0 ? `(max-width: ${minWidth - 0.02}px)` : null;
    const isCompact = useMediaQuery(compactQuery);

    if (isCompact) {
        return (
            <ListView
                itemView={itemView}
                emptyView={emptyView}
                namespace={gridViewProps.namespace}
            />
        );
    }

    return <GridView {...gridViewProps} />;
};

export default AutoView;
