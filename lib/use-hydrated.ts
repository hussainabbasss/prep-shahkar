import { useSyncExternalStore } from "react";

const never = () => () => {};

/**
 * False until React is running. Submit buttons stay disabled until then: a form sent any earlier
 * would fall back to a plain GET, which puts every field (including passwords) in the URL.
 */
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);
