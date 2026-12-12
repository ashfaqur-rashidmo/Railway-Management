"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { authClient, useSession } from "@/lib/auth-client";
import { dashboardPathForRole, getUserRole } from "@/lib/roles";

const PLACEHOLDER_AVATAR = "/avatar-placeholder.svg";

export function AuthNavActions({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const user = session?.user;

  const handleSignOut = async() => {
    setIsSigningOut(true);

    try {
      await authClient.signOut();
      router.refresh();
      router.push("/");
      onNavigate?.();
    } finally {
      setIsSigningOut(false);
    }
  }

  if (isPending) {
    return <div className="h-9 w-28 animate-pulse rounded-lg bg-slate-200" aria-hidden="true" />;
  }

  if (!user) {
    return (
      <>
        <Link
          href="/signin"
          onClick={onNavigate}
          className="rounded-lg px-3 py-2 text-[13px] font-semibold text-slate-900 transition-colors hover:text-rail"
        >
          Log in
        </Link>
        <Link
          href="/signup"
          onClick={onNavigate}
          className="rounded-full border border-slate-300 bg-white px-4 py-2 text-[13px] font-semibold text-slate-900 shadow-sm transition-colors hover:border-slate-400 hover:bg-slate-50"
        >
          Sign up
        </Link>
      </>
    );
  }

  const dashboardHref = dashboardPathForRole(
    getUserRole((user as { role?: unknown }).role),
  );
  const displayName = user.name || user.email || "Account";
  const avatarSrc = user.image && user.image.trim().length > 0 ? user.image : PLACEHOLDER_AVATAR;
  const avatarAlt = user.image ? `${displayName} profile picture` : "Profile picture placeholder";

  return (
    <div className="flex items-center gap-2">
      <Link
        href={dashboardHref}
        onClick={onNavigate}
        className="inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-rail"
      >
        <Image
          src={avatarSrc}
          alt={avatarAlt}
          className="size-8 rounded-full border border-slate-200 object-cover"
          width={32}
          height={32}
          referrerPolicy="no-referrer"
          unoptimized
        />
        <span className="hidden max-w-32 truncate sm:block">{displayName}</span>
      </Link>

      <Link
        href={dashboardHref}
        onClick={onNavigate}
        className="rounded-lg px-3 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-rail"
      >
        Dashboard
      </Link>

      <Button
        type="button"
        variant="outline"
        disabled={isSigningOut}
        onClick={handleSignOut}
        className="h-9 rounded-lg px-3 text-[13px] font-semibold"
      >
        {isSigningOut ? "Signing out..." : "Sign out"}
      </Button>
    </div>
  );
}
