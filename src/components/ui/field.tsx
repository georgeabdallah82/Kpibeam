import type { InputHTMLAttributes } from "react";

export function Field({ label, id, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; id: string }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input
        id={id}
        name={id}
        className="min-h-11 rounded-sm border border-line bg-raised px-4 text-base text-paper outline-none placeholder:text-muted focus:border-paper"
        {...props}
      />
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-sm border border-coral/40 px-4 py-3 text-sm text-coral">
      {message}
    </p>
  );
}
