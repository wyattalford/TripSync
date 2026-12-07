import { describe, expect, test } from "bun:test";
import { openPickersOnClick, opensPicker } from "../../frontend/src/datePicker.ts";

function input(type: string, extra: Record<string, unknown> = {}) {
  let opened = 0;
  return { element: { tagName: "INPUT", type, disabled: false, readOnly: false, showPicker: () => { opened += 1; }, ...extra }, opened: () => opened };
}

describe("date fields open their picker on click", () => {
  test("applies to enabled date and time inputs", () => {
    for (const type of ["date", "datetime-local", "time", "month", "week"]) expect(opensPicker(input(type).element)).toBe(true);
  });

  test("ignores other inputs, disabled or read-only fields, and browsers without showPicker", () => {
    for (const type of ["text", "number", "email", "checkbox"]) expect(opensPicker(input(type).element)).toBe(false);
    expect(opensPicker(input("date", { disabled: true }).element)).toBe(false);
    expect(opensPicker(input("date", { readOnly: true }).element)).toBe(false);
    expect(opensPicker(input("date", { showPicker: undefined }).element)).toBe(false);
    expect(opensPicker({ tagName: "BUTTON", type: "date" })).toBe(false);
    expect(opensPicker(null)).toBe(false);
  });

  test("one page-wide listener opens the clicked field's picker and can be removed", () => {
    const listeners = new Map<string, (event: Event) => void>();
    const root = {
      addEventListener: (name: string, listener: (event: Event) => void) => { listeners.set(name, listener); },
      removeEventListener: (name: string) => { listeners.delete(name); },
    } as unknown as Document;
    const date = input("datetime-local");
    const text = input("text");
    const remove = openPickersOnClick(root);
    listeners.get("click")!({ target: date.element } as unknown as Event);
    listeners.get("click")!({ target: text.element } as unknown as Event);
    expect(date.opened()).toBe(1);
    expect(text.opened()).toBe(0);
    remove();
    expect(listeners.has("click")).toBe(false);
  });

  test("a browser refusing to open the picker does not break the page", () => {
    const listeners = new Map<string, (event: Event) => void>();
    const root = { addEventListener: (name: string, l: (event: Event) => void) => { listeners.set(name, l); }, removeEventListener: () => {} } as unknown as Document;
    openPickersOnClick(root);
    const refusing = input("date", { showPicker: () => { throw new Error("NotAllowedError"); } });
    expect(() => listeners.get("click")!({ target: refusing.element } as unknown as Event)).not.toThrow();
  });
});
