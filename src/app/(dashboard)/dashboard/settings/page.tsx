import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SettingsForm } from "@/components/settings/settings-form";

export const metadata = {
  title: "Configuración del Despacho | Sistema Contable",
  description:
    "Administra los datos profesionales del contador y los parámetros globales del sistema.",
};

export default async function SettingsPage() {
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

  const { data: settings } = await supabase
    .from("accountant_settings")
    .select("*")
    .limit(1)
    .maybeSingle();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-heading text-primary">
          Configuración del Despacho
        </h1>
        <p className="text-muted-foreground mt-1 font-medium">
          {profile.role === "super_admin"
            ? "Administra los datos profesionales del contador y los parámetros globales del sistema"
            : "Información profesional y datos fiscales oficiales del despacho contable"}
        </p>
      </div>

      <SettingsForm
        initialSettings={settings}
        isSuperAdmin={profile.role === "super_admin"}
        userRole={profile.role ?? "assistant"}
      />
    </div>
  );
}
