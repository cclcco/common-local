import { ImportForm } from "./import-form";

export default function ImportPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Import listings</h1>
        <p className="text-sm text-[#8A857A]">
          Upload the CSV exported from the Listings tab of the capture sheet.
          Check file shows what will happen to every row. Import saves the new
          and possible duplicate rows as Draft, so nothing goes public until you
          publish it.
        </p>
      </div>
      <ImportForm />
    </div>
  );
}
