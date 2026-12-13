import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  is_admin: boolean;
  member_until: string | null;
};

// Bọc cache() để layout và trang trong cùng một lượt tải chỉ hỏi Supabase một lần.
export const getSession = cache(async function getSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null, isMember: false };
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single<Profile>();
  const isMember =
    !!profile && (profile.is_admin || (!!profile.member_until && new Date(profile.member_until) > new Date()));
  return { supabase, user, profile, isMember };
});

export async function requireUser(next = "/account") {
  const s = await getSession();
  if (!s.user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return s as typeof s & { user: NonNullable<typeof s.user>; profile: Profile };
}

export async function requireAdmin() {
  const s = await requireUser("/admin");
  if (!s.profile?.is_admin) redirect("/");
  return s;
}
