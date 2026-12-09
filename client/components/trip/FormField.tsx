import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type FormFieldProps = {
  label: string;
  /** Input id, also used to focus the first invalid field on submit. */
  htmlFor: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
};

/** Label + hint + error wrapper shared by the passenger/contact forms. */
export function FormField({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="block text-xs font-medium text-slate-600"
      >
        {label}
      </label>
      {hint && !error && (
        <p className="mt-0.5 text-[11px] text-slate-400">{hint}</p>
      )}
      <div className="mt-1.5">{children}</div>
      {error && (
        <p role="alert" className="mt-1.5 text-[11px] font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

type FieldInputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  icon?: ReactNode;
  invalid?: boolean;
};

/** Bordered text input with an optional leading icon, h-12 like the search fields. */
export function FieldInput({
  icon,
  invalid = false,
  className,
  ...props
}: FieldInputProps) {
  return (
    <span
      className={cn(
        "flex h-12 items-center gap-2 rounded-lg border bg-white px-3 transition focus-within:ring-2",
        invalid
          ? "border-red-400 focus-within:ring-red-100"
          : "border-slate-200 focus-within:border-rail focus-within:ring-rail/10",
      )}
    >
      {icon && <span className="shrink-0 text-slate-400">{icon}</span>}
      <input
        aria-invalid={invalid || undefined}
        className={cn(
          "w-full min-w-0 bg-transparent text-sm font-medium text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400",
          className,
        )}
        {...props}
      />
    </span>
  );
}
