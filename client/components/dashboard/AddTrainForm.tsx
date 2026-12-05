"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Info, RotateCcw, TrainFront } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { cn } from "@/lib/utils";

/**
 * Train identity form (see docs/database-design.md §4.2 `trains`):
 * `code`, `name`, and `active` only. Operator assignments are added
 * by the server from the signed-in session when this is connected.
 * Route/date/capacity/fare belong to a journey, not a train.
 *
 * TODO: Connect submission to POST /api/trains (docs/api-design.md
 * §2.2) when the database layer is implemented. For now submitting
 * only validates locally and previews the result — nothing is saved.
 */
const trainSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Train code is required")
    .max(20, "Train code must be at most 20 characters")
    .regex(
      /^[A-Za-z0-9-]+$/,
      "Use only letters, numbers, or hyphens"
    ),
  name: z
    .string()
    .trim()
    .min(2, "Train name must be at least 2 characters")
    .max(80, "Train name must be at most 80 characters"),
  active: z.boolean(),
});

type TrainFormValues = z.infer<typeof trainSchema>;

const emptyValues: TrainFormValues = {
  code: "",
  name: "",
  active: true,
};

export function AddTrainForm() {
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<TrainFormValues>({
    resolver: zodResolver(trainSchema),
    defaultValues: emptyValues,
    mode: "onBlur",
  });

  const [submittedTrains, setSubmittedTrains] = useState<TrainFormValues[]>([]);

  const watchedCode = useWatch({ control, name: "code" });
  const watchedName = useWatch({ control, name: "name" });
  const watchedActive = useWatch({ control, name: "active" });

  function onSubmit(values: TrainFormValues) {
    // Demo-only for now: keep the entry in local state and show it in
    // the preview/list. No API or database call is made yet.
    setSubmittedTrains((current) => [values, ...current]);
  }

  function handleReset() {
    reset(emptyValues);
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <Card>
        <CardHeader>
          <CardTitle>Add a train</CardTitle>
          <CardDescription>
            Train identity only — journeys, dates, seats, and fare are
            scheduled separately afterwards.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              <Field data-invalid={Boolean(errors.code)}>
                <FieldLabel htmlFor="train-code">Train code</FieldLabel>
                <Input
                  id="train-code"
                  placeholder="e.g. 751"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.code)}
                  {...register("code")}
                />
                <FieldDescription>
                  Short, unique code for this train (letters, numbers, or
                  hyphens).
                </FieldDescription>
                {errors.code?.message && (
                  <FieldError>{errors.code.message}</FieldError>
                )}
              </Field>

              <Field data-invalid={Boolean(errors.name)}>
                <FieldLabel htmlFor="train-name">Train name</FieldLabel>
                <Input
                  id="train-name"
                  placeholder="e.g. Subarna Express"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.name)}
                  {...register("name")}
                />
                <FieldDescription>
                  The name passengers will see when searching for journeys.
                </FieldDescription>
                {errors.name?.message && (
                  <FieldError>{errors.name.message}</FieldError>
                )}
              </Field>

              <Controller
                name="active"
                control={control}
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldTitle>Active train</FieldTitle>
                      <FieldDescription>
                        Turn this off to hide the train from new journey
                        scheduling.
                      </FieldDescription>
                    </FieldContent>
                    <Switch
                      id="train-active"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      aria-label="Active train"
                    />
                  </Field>
                )}
              />

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  type="submit"
                  className="h-11 bg-rail px-5 text-white hover:bg-rail-soft"
                >
                  Add train
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 px-4"
                  onClick={handleReset}
                >
                  <RotateCcw aria-hidden="true" />
                  Reset form
                </Button>
              </div>
            </FieldGroup>
          </form>

          <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Assigned operator is added automatically from your signed-in
            account when saving is connected — you never pick it here.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:sticky lg:top-6">
        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
            <CardDescription>How this train will appear.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-paper p-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-rail text-white">
                <TrainFront className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-heading text-base font-bold text-slate-900">
                  {watchedName.trim() || "Your train name"}
                </p>
                <p className="text-sm text-slate-500">
                  Code:{" "}
                  <span className="font-medium text-slate-700">
                    {watchedCode.trim() || "—"}
                  </span>
                </p>
              </div>
              <span
                className={cn(
                  "inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
                  watchedActive
                    ? "bg-emerald-50 text-rail"
                    : "bg-slate-100 text-slate-500"
                )}
              >
                {watchedActive ? "Active" : "Inactive"}
              </span>
            </div>
          </CardContent>
        </Card>

        {submittedTrains.length > 0 ? (
          <>
            <Alert className="border-emerald-200 bg-emerald-50 text-emerald-900 [&>svg]:text-emerald-700">
              <CheckCircle2 />
              <AlertTitle>Train received (demo only)</AlertTitle>
              <AlertDescription className="text-emerald-800">
                “{submittedTrains[0].name}” ({submittedTrains[0].code}) was
                captured by this form but <strong>not saved</strong> — the
                database connection comes later.
              </AlertDescription>
            </Alert>

            <Card>
              <CardHeader>
                <CardTitle>Added in this session</CardTitle>
                <CardDescription>
                  Local preview only — nothing is stored yet.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-2">
                  {submittedTrains.map((train, index) => (
                    <li
                      key={`${train.code}-${index}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                    >
                      <span className="min-w-0 truncate font-medium text-slate-900">
                        {train.name}
                      </span>
                      <span className="shrink-0 text-xs text-slate-500">
                        {train.code} · {train.active ? "Active" : "Inactive"}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </>
        ) : (
          <Alert>
            <Info />
            <AlertTitle>Nothing saved yet</AlertTitle>
            <AlertDescription>
              Fill in the form and choose “Add train” — for now the result
              only appears here as a preview.
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}
