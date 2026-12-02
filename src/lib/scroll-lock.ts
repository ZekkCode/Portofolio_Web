let activeLockCount = 0;
let savedBodyOverflow = "";

/**
 * Ref-counted body scroll lock so overlapping or rapidly toggled modals
 * can never capture "hidden" as the original overflow value or leave
 * page scrolling permanently stuck.
 */
export function lockBodyScroll(): () => void {
  if (typeof document === "undefined") return () => {};

  if (activeLockCount === 0) {
    const current = document.body.style.overflow;
    savedBodyOverflow = current === "hidden" ? "" : current;
    document.body.style.overflow = "hidden";
  }
  activeLockCount += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeLockCount = Math.max(0, activeLockCount - 1);
    if (activeLockCount === 0 && typeof document !== "undefined") {
      document.body.style.overflow = savedBodyOverflow;
    }
  };
}
