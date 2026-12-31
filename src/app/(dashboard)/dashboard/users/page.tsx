import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { UsersManagement } from "@/components/users/users-management";
import type { Database } from "@/lib/database.types";

export const metadata = {
  title: "Gestión de Usuarios | Sistema Contable",
  description:
    "Aprobación de accesos al sistema y administración de roles de usuario.",
};

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export default async function UsersPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.is_approved) {
    redirect("/pending-approval");
  }

  // Only super_admin or admin can access user management
  if (profile.role !== "super_admin" && profile.role !== "admin") {
    redirect("/dashboard");
  }

  const adminClient = createAdminClient();
  const dbClient = adminClient ?? supabase;

  const { data: profiles } = await dbClient
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  let enrichedProfiles: (ProfileRow & { full_name?: string | null })[] =
    (profiles as ProfileRow[]) ?? [];

  if (adminClient) {
    try {
      const { data: authData } = await adminClient.auth.admin.listUsers();
      if (authData?.users) {
        const nameMap = new Map<string, string>();
        for (const u of authData.users) {
          if (u.user_metadata?.full_name) {
            nameMap.set(u.id, String(u.user_metadata.full_name));
          }
        }
        enrichedProfiles = enrichedProfiles.map((p) => ({
          ...p,
          full_name: nameMap.get(p.id) ?? null,
        }));
      }
    } catch {
      // Fallback to plain profiles if auth listing fails
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-heading text-primary">
          Gestión de Usuarios
        </h1>
        <p className="text-muted-foreground mt-1 font-medium">
          Aprobación de accesos al sistema y administración de roles de usuario
        </p>
      </div>

      <UsersManagement
        initialProfiles={enrichedProfiles}
        currentUserId={user.id}
        currentUserRole={profile.role}
      />
    </div>
  );
}
