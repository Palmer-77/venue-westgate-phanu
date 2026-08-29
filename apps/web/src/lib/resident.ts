import { useQuery } from "@tanstack/react-query";
import type { HouseMemberDto } from "@vwg/shared";
import { api } from "./api";
import { useLiffAuth } from "./liff-auth";

export function useResidentProfile() {
  const { user, loading: authLoading, configured } = useLiffAuth();
  const devMode = !configured;

  const query = useQuery({
    queryKey: ["resident-me"],
    queryFn: () => api.get<{ member: HouseMemberDto | null }>("/liff/resident/me"),
    enabled: devMode || (!authLoading && !!user),
  });

  const member = query.data?.member ?? null;
  const loading = authLoading || query.isLoading;

  return {
    member,
    loading,
    configured,
    devMode,
    isApproved: member?.status === "approved",
    isPending: member?.status === "pending",
    isRejected: member?.status === "rejected",
    needsRegister: !member || member.status === "rejected",
    refetch: query.refetch,
  };
}
