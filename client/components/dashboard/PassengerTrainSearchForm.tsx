"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeftRight, Info, Route, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/**
 * Passenger journey search: pick a "from" station and a "to"
 * destination, then a journey date.
 *
 * TODO: Connect to GET /api/journeys?origin=&destination=&date=
 * (docs/api-design.md §2.2) when the database layer is implemented.
 * For now submitting only summarises the chosen route locally —
 * no API or database call is made and no trains are faked.
 */

const STATIONS = [
  { code: "DHK", label: "Dhaka — Kamalapur" },
  { code: "CTG", label: "Chattogram" },
  { code: "SYL", label: "Sylhet" },
  { code: "RAJ", label: "Rajshahi" },
  { code: "KHU", label: "Khulna" },
  { code: "BAR", label: "Barishal" },
  { code: "COX", label: "Cox's Bazar" },
  { code: "MYM", label: "Mymensingh" },
] as const;

type StationCode = (typeof STATIONS)[number]["code"];

const searchSchema = z
  .object({
    from: z.string().min(1, "Select your starting station"),
    to: z.string().min(1, "Select your destination station"),
    date: z.string().min(1, "Select a journey date"),
  })
  .refine((data) => data.from !== data.to, {
    message: "From and To stations cannot be the same",
    path: ["to"],
  });

type SearchFormValues = z.infer<typeof searchSchema>;

function stationLabel(code: string): string {
  return STATIONS.find((station) => station.code === code)?.label ?? code;
}

function formatDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function StationSelect({
  id,
  value,
  onValueChange,
  placeholder,
  ariaLabel,
}: {
  id: string;
  value?: string;
  onValueChange: (value: StationCode) => void;
  placeholder: string;
  ariaLabel: string;
}) {
  return (
    <Select
      value={value || undefined}
      onValueChange={(nextValue) => {
        if (nextValue) onValueChange(nextValue as StationCode);
      }}
    >
      <SelectTrigger id={id} aria-label={ariaLabel} className="h-11 w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {STATIONS.map((station) => (
          <SelectItem key={station.code} value={station.code}>
            {station.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function PassengerTrainSearchForm() {
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<SearchFormValues>({
    resolver: zodResolver(searchSchema),
    defaultValues: { from: "", to: "", date: "" },
    mode: "onBlur",
  });

  const [lastSearch, setLastSearch] = useState<SearchFormValues | null>(null);

  const fromValue = useWatch({ control, name: "from" });
  const toValue = useWatch({ control, name: "to" });

  function handleSwap() {
    setValue("from", toValue, { shouldValidate: true, shouldTouch: true });
    setValue("to", fromValue, { shouldValidate: true, shouldTouch: true });
  }

  function onSubmit(values: SearchFormValues) {
    // Demo-only for now: summarise the route locally. Train results
    // will come from the journeys API once it is implemented.
    setLastSearch(values);
  }

  return (
    <div className="grid gap-5">
      <Card>
        <CardHeader>
          <CardTitle>Find trains</CardTitle>
          <CardDescription>
            Choose where you are travelling from and your destination.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              <div className="grid items-start gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
                <Field data-invalid={Boolean(errors.from)}>
                  <FieldLabel htmlFor="from-station">From station</FieldLabel>
                  <Controller
                    name="from"
                    control={control}
                    render={({ field }) => (
                      <StationSelect
                        id="from-station"
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="Select starting station"
                        ariaLabel="From station"
                      />
                    )}
                  />
                  {errors.from?.message && (
                    <FieldError>{errors.from.message}</FieldError>
                  )}
                </Field>

                <div className="flex justify-center pt-1 md:pt-7">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    onClick={handleSwap}
                    aria-label="Swap from and to stations"
                    title="Swap stations"
                  >
                    <ArrowLeftRight aria-hidden="true" />
                  </Button>
                </div>

                <Field data-invalid={Boolean(errors.to)}>
                  <FieldLabel htmlFor="to-station">To station</FieldLabel>
                  <Controller
                    name="to"
                    control={control}
                    render={({ field }) => (
                      <StationSelect
                        id="to-station"
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="Select destination"
                        ariaLabel="To station"
                      />
                    )}
                  />
                  {errors.to?.message && (
                    <FieldError>{errors.to.message}</FieldError>
                  )}
                </Field>
              </div>

              <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                <Field data-invalid={Boolean(errors.date)}>
                  <FieldLabel htmlFor="journey-date">Journey date</FieldLabel>
                  <Input
                    id="journey-date"
                    type="date"
                    className="h-11"
                    aria-invalid={Boolean(errors.date)}
                    {...register("date")}
                  />
                  {errors.date?.message && (
                    <FieldError>{errors.date.message}</FieldError>
                  )}
                </Field>

                <Button
                  type="submit"
                  className="h-11 bg-rail px-6 text-white hover:bg-rail-soft"
                >
                  <Search aria-hidden="true" />
                  Search trains
                </Button>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      {lastSearch ? (
        <Alert>
          <Route />
          <AlertTitle>
            {stationLabel(lastSearch.from)} → {stationLabel(lastSearch.to)}
          </AlertTitle>
          <AlertDescription>
            {formatDate(lastSearch.date)} — search results are not connected
            yet. Train times and available seats for this route will appear
            here once the journeys API is implemented.
          </AlertDescription>
        </Alert>
      ) : (
        <Alert>
          <Info />
          <AlertTitle>How it works</AlertTitle>
          <AlertDescription>
            Pick your starting station, destination, and travel date, then
            choose “Search trains”. Results will be connected to live
            journey data later.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
