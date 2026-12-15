import Link from "next/link";
import { Brand } from "@/components/ui/brand";
import { Container } from "@/components/ui/container";
import { OperatorInviteAcceptForm } from "@/components/auth/OperatorInviteAcceptForm";

/** Public acceptance page for an admin-sent operator invitation (?token=...). */
export default async function OperatorInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] | undefined }>;
}) {
  const { token } = await searchParams;
  const tokenValue = Array.isArray(token) ? token[0] ?? "" : token ?? "";

  return (
    <main className="min-h-screen bg-paper">
      <Container className="flex min-h-screen items-center justify-center py-10">
        <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-8 flex flex-col items-center gap-4 text-center">
            <Brand />
            <div className="grid gap-2">
              <h1 className="font-heading text-2xl font-bold tracking-tight text-slate-900">
                You’re invited to operate
              </h1>
              <p className="text-sm leading-6 text-slate-600">
                Accept the invitation to create your RailBondhu operator
                account.
              </p>
            </div>
          </div>

          <OperatorInviteAcceptForm token={tokenValue} />

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link href="/signin" className="font-medium text-rail hover:text-rail-soft">
              Sign in
            </Link>
          </p>
        </section>
      </Container>
    </main>
  );
}
