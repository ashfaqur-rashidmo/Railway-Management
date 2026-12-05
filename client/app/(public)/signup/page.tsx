import Link from "next/link";
import { Brand } from "@/components/ui/brand";
import { Container } from "@/components/ui/container";
import { SignUpForm } from "@/components/auth/SignUpForm";

export default function SignUpPage() {
  return (
    <main className="min-h-screen bg-paper">
      <Container className="flex min-h-screen items-center justify-center py-10">
        <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-8 flex flex-col items-center gap-4 text-center">
            <Brand />
            <div className="grid gap-2">
              <h1 className="font-heading text-2xl font-bold tracking-tight text-slate-900">
                Create your account
              </h1>
              <p className="text-sm leading-6 text-slate-600">
                Sign up to book tickets and manage your trips.
              </p>
            </div>
          </div>

          <SignUpForm />

          <p className="mt-6 text-center text-sm text-slate-600">
            <Link href="/" className="font-medium text-rail hover:text-rail-soft">
              Back to home
            </Link>
          </p>
        </section>
      </Container>
    </main>
  );
}
