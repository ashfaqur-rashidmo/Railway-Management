import { Info } from "lucide-react";
import { AddTrainForm } from "@/components/dashboard/AddTrainForm";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// TODO: Protect with requireRole("operator") when train data is connected.
export default function OperatorTrainsPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Operator · Manage</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Trains
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Add train information for the trains you operate. After a train
          exists, its journeys — date, route, capacity, and fare — are
          scheduled separately under Journeys.
        </p>
      </header>

      <Alert className="border-amber-200 bg-amber-50 text-amber-900 [&>svg]:text-amber-700">
        <Info />
        <AlertTitle>Form only — nothing is saved yet</AlertTitle>
        <AlertDescription className="text-amber-800">
          This form collects train information in the browser only. The
          database connection (POST /api/trains) will be implemented later.
        </AlertDescription>
      </Alert>

      <AddTrainForm />
    </div>
  );
}
