import { Check, Mail, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { FieldInput, FormField } from "@/components/trip/FormField";
import { isValidBdMobile, type ContactDraft, type ContactErrors } from "@/lib/passengers";

type ContactFormProps = {
  contact: ContactDraft;
  errors: ContactErrors;
  showErrors: boolean;
  onChange: (patch: Partial<ContactDraft>) => void;
  className?: string;
};

/** Where the PNR / e-ticket goes: +880 mobile and email. */
export function ContactForm({
  contact,
  errors,
  showErrors,
  onChange,
  className,
}: ContactFormProps) {
  const mobileValid = isValidBdMobile(contact.mobile);

  return (
    <section
      aria-label="Contact for the ticket"
      className={cn(
        "rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5",
        className,
      )}
    >
      <h3 className="font-heading text-sm font-bold text-slate-900">
        Contact for the ticket
      </h3>
      <p className="mt-1 text-xs leading-5 text-slate-500">
        We send your PNR and e-ticket here by SMS and email. Nothing else.
      </p>

      <div className="mt-4 space-y-4">
        <FormField
          label="Mobile number"
          htmlFor="contact-mobile"
          error={showErrors ? errors.mobile : undefined}
        >
          <div className="flex items-center gap-2">
            <span className="flex h-12 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700">
              <span
                aria-hidden="true"
                className="grid size-5 place-items-center rounded-full bg-rail/10 text-[9px] font-bold text-rail-deep"
              >
                BD
              </span>
              +880
            </span>
            <div className="relative min-w-0 flex-1">
              <FieldInput
                id="contact-mobile"
                name="contact-mobile"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="1712 345678"
                value={contact.mobile}
                invalid={Boolean(showErrors && errors.mobile)}
                onChange={(event) => onChange({ mobile: event.target.value })}
                icon={<Phone className="size-4" />}
                className="pr-9"
              />
              {mobileValid && (
                <Check
                  aria-label="Mobile number looks valid"
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-rail"
                />
              )}
            </div>
          </div>
        </FormField>

        <FormField
          label="Email for the ticket"
          htmlFor="contact-email"
          error={showErrors ? errors.email : undefined}
        >
          <FieldInput
            id="contact-email"
            name="contact-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={contact.email}
            invalid={Boolean(showErrors && errors.email)}
            onChange={(event) => onChange({ email: event.target.value })}
            icon={<Mail className="size-4" />}
          />
        </FormField>
      </div>
    </section>
  );
}
