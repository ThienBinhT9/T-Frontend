"use client";

import { useAppQuery } from "@/hooks/useAppQuery";
import { authQueries } from "../services/query";
import { getUserType } from "../utils";

export function useCurrentUser() {
  const query = useAppQuery({ ...authQueries.me(), enabled: false });

  const user = query.data?.data ?? null;
  const userType = getUserType(user);

  return {
    ...query,
    user,
    userType,
    isAuthenticated: userType === "standard",
  };
}
