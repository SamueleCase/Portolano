import { type Ref, type RefCallback, useCallback } from "react";

function attach<T>(ref: Ref<T> | undefined, value: T): () => void {
  if (typeof ref === "function") {
    const cleanup = ref(value);
    return typeof cleanup === "function" ? cleanup : () => ref(null);
  }
  if (ref) ref.current = value;
  return () => {
    if (ref) ref.current = null;
  };
}

/**
 * One ref for two: the ref a component receives and the ref of a motion
 * primitive it adds (magnet, light of the cursor).
 */
export function useComposedRef<T>(first: Ref<T> | undefined, second: Ref<T> | undefined) {
  return useCallback<RefCallback<T>>(
    (value) => {
      if (value === null) return undefined;
      const detachFirst = attach(first, value);
      const detachSecond = attach(second, value);
      return () => {
        detachFirst();
        detachSecond();
      };
    },
    [first, second],
  );
}
