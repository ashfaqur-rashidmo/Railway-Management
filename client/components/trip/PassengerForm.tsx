import { IdCard, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { FieldInput, FormField } from "@/components/trip/FormField";
import {
  GENDERS,
  hasPassengerErrors,
  type PassengerDraft,
  type PassengerErrors,
} from "@/lib/passengers";

type PassengerFormProps = {
  passenger: PassengerDraft;
  /** 0-based position; passenger 1 is the lead passenger. */
  index: number;
  errors: PassengerErrors;
  showErrors: boolean;
  onChange: (index: number, patch: Partial<PassengerDraft>) => void;
  className?: string;
};

/** One traveller card: name as on ID, age, gender, optional NID. */
export function PassengerForm({
  passenger,
  index,
  errors,
  showErrors,
  onChange,
  className,
}: PassengerFormProps) {
  const invalid = showErrors && hasPassengerErrors(errors);
  const nameId = `passenger-${index}-fullName`;
  const ageId = `passenger-${index}-age`;
  const nidId = `passenger-${index}-nid`;

  return (
    <section
      aria-label={`Passenger ${index + 1}, seat ${passenger.seat}`}
      className={cn(
        "rounded-xl border bg-white p-4 shadow-sm sm:p-5",
        invalid ? "border-red-300" : "border-slate-200",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-heading text-sm font-bold text-slate-900">
          Passenger {index + 1}
        </h3>
        <span className="rounded bg-rail/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rail-deep">
          {passenger.seat}
        </span>
        {index === 0 && (
          <span className="ml-auto text-[11px] text-slate-400">
            Lead passenger
          </span>
        )}
      </div>

      <div className="mt-4 space-y-4">
        <FormField
          label="Full name (as on ID)"
          htmlFor={nameId}
          error={showErrors ? errors.fullName : undefined}
        >
          <FieldInput
            id={nameId}
            name={nameId}
            autoComplete="name"
            placeholder="e.g. Nusrat Jahan"
            value={passenger.fullName}
            invalid={Boolean(showErrors && errors.fullName)}
            onChange={(event) =>
              onChange(index, { fullName: event.target.value })
            }
            icon={<User className="size-4" />}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
          <FormField
            label="Age"
            htmlFor={ageId}
            error={showErrors ? errors.age : undefined}
          >
            <FieldInput
              id={ageId}
              name={ageId}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="29"
              value={passenger.age}
              invalid={Boolean(showErrors && errors.age)}
              onChange={(event) =>
                onChange(index, {
                  age: event.target.value.replace(/[^\d]/g, "").slice(0, 3),
                })
              }
              icon={<User className="size-4" />}
            />
          </FormField>

          <div>
            <span
              id={`passenger-${index}-gender-label`}
              className="block text-xs font-medium text-slate-600"
            >
              Gender
            </span>
            <div
              id={`passenger-${index}-gender`}
              tabIndex={-1}
              role="radiogroup"
              aria-labelledby={`passenger-${index}-gender-label`}
              aria-invalid={showErrors && errors.gender ? true : undefined}
              className={cn(
                "mt-1.5 grid h-12 grid-cols-3 items-center gap-1 rounded-lg bg-slate-100 p-1",
                showErrors && errors.gender && "ring-2 ring-red-200",
              )}
            >
              {GENDERS.map((gender) => {
                const selected = passenger.gender === gender;
                return (
                  <button
                    key={gender}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onChange(index, { gender })}
                    className={cn(
                      "h-full rounded-md text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-rail",
                      selected
                        ? "bg-white font-semibold text-slate-900 shadow-sm"
                        : "text-slate-500 hover:text-slate-800",
                    )}
                  >
                    {gender}
                  </button>
                );
              })}
            </div>
            {showErrors && errors.gender && (
              <p
                role="alert"
                className="mt-1.5 text-[11px] font-medium text-red-600"
              >
                {errors.gender}
              </p>
            )}
          </div>
        </div>

        <FormField
          label="NID or birth registration no."
          htmlFor={nidId}
          error={showErrors ? errors.nid : undefined}
        >
          <FieldInput
            id={nidId}
            name={nidId}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Optional for children under 12"
            value={passenger.nid}
            invalid={Boolean(showErrors && errors.nid)}
            onChange={(event) =>
              onChange(index, {
                nid: event.target.value.replace(/[^\d]/g, "").slice(0, 17),
              })
            }
            icon={<IdCard className="size-4" />}
          />
        </FormField>
      </div>
    </section>
  );
}
