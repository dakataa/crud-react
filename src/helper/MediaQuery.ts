import { useCallback, useSyncExternalStore } from "react";

export type Breakpoint = "sm" | "md" | "lg" | "xl" | "xxl";

// Bootstrap 5 grid breakpoints, in pixels.
export const breakpoints: Record<Breakpoint, number> = {
    sm: 576,
    md: 768,
    lg: 992,
    xl: 1200,
    xxl: 1400
};

export const resolveBreakpoint = (breakpoint: Breakpoint | number): number =>
    typeof breakpoint === "number" ? breakpoint : breakpoints[breakpoint];

const canMatchMedia = () =>
    typeof window !== "undefined" && typeof window.matchMedia === "function";

/**
 * Tells whether the media query matches and updates when it changes.
 * Returns false for a null query and where matchMedia is not available.
 */
export function useMediaQuery(query: string | null): boolean {
    const subscribe = useCallback(
        (onChange: () => void) => {
            if (query === null || !canMatchMedia()) {
                return () => {};
            }

            const mediaQueryList = window.matchMedia(query);
            mediaQueryList.addEventListener("change", onChange);

            return () => mediaQueryList.removeEventListener("change", onChange);
        },
        [query]
    );

    const getSnapshot = () => {
        if (query === null || !canMatchMedia()) {
            return false;
        }

        return window.matchMedia(query).matches;
    };

    return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
