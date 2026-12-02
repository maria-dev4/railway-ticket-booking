"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LoaderIcon } from "@/components/icons";
import { useAuth } from "@/providers/auth-provider";

interface AuthGuardProps {
  children: React.ReactNode;
}

export default function AuthGuard({ children }: AuthGuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <LoaderIcon className="h-4 w-4 animate-spin" />
          Signing you in...
        </div>
      </div>
    );
  }

  if (!user) {
    const next = pathname + (searchParams.toString() ? `?${searchParams.toString()}` : "");
    router.replace(`/login?next=${encodeURIComponent(next)}`);

    return null;
  }

  return <>{children}</>;
}
