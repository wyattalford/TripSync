// Clicking anywhere in a date or time field opens the browser's picker, not only its small icon.
// User testing: "it'd be nice if the calendar popped up right away… whenever you click on it."

const PICKER_TYPES = new Set(["date", "datetime-local", "time", "month", "week"]);

type PickerTarget = { tagName?: string; type?: string; disabled?: boolean; readOnly?: boolean; showPicker?: () => void };

/** Whether a clicked element is an enabled, editable date or time input that can open a picker. */
export function opensPicker(target: PickerTarget | null): target is PickerTarget & { showPicker: () => void } {
  return Boolean(target && target.tagName === "INPUT" && PICKER_TYPES.has(target.type ?? "")
    && !target.disabled && !target.readOnly && typeof target.showPicker === "function");
}

/** Installs one click listener for the whole page; returns a function that removes it. */
export function openPickersOnClick(root: Pick<Document, "addEventListener" | "removeEventListener"> = document): () => void {
  const listener = (event: Event) => {
    const target = event.target as PickerTarget | null;
    if (!opensPicker(target)) return;
    try {
      target.showPicker();
    } catch {
      // Some browsers refuse showPicker (for example inside cross-origin frames); typing still works.
    }
  };
  root.addEventListener("click", listener);
  return () => root.removeEventListener("click", listener);
}
