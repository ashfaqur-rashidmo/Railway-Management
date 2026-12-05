import type { ReactNode } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/footer";

/**
 * Public pages (home, sign in, sign up) get the site navbar and
 * footer. Dashboard routes live outside this group and render in
 * their own app-shell layout without them.
 */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Navbar />
      {children}
      <Footer />
    </>
  );
}
