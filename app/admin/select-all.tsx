"use client";

// Ticks or unticks every row checkbox in the same form.
export function SelectAll() {
  return (
    <input
      type="checkbox"
      aria-label="Select all on this page"
      onChange={(e) => {
        const checked = e.currentTarget.checked;
        e.currentTarget.form
          ?.querySelectorAll<HTMLInputElement>('input[name="ids"]')
          .forEach((box) => {
            box.checked = checked;
          });
      }}
    />
  );
}
