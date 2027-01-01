"use client";

import { useAppSelector } from "@/store/hooks";
import { useRouter } from "next/navigation";
import React, { useEffect } from "react";

export default function ProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isRestoring } = useAppSelector((state) => state.user);
  const router = useRouter();

  useEffect(() => {
    if (!user && !isRestoring) {
      router.push("/");
    }
  }, [user, isRestoring, router]);

  if (!user) {
    return (
      <p role="status" className="p-6 text-center text-gray-700">
        Loading…
      </p>
    );
  }

  return <div>{children}</div>;
}
