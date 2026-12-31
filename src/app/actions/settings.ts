"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  accountantSettingsSchema,
  type AccountantSettingsFormValues,
} from "@/lib/validations/settings";
import type { Database } from "@/lib/database.types";

export type SettingsActionResult = {
  success: boolean;
  error?: string;
};

export async function getAccountantSettings(): Promise<
  Database["public"]["Tables"]["accountant_settings"]["Row"] | null
> {
  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("accountant_settings")
    .select("*")
    .limit(1)
    .maybeSingle();

  return settings;
}

export async function updateAccountantSettings(
  formData: AccountantSettingsFormValues
): Promise<SettingsActionResult> {
  // 1. Authenticate user
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "No se ha encontrado una sesión activa. Inicie sesión nuevamente.",
    };
  }

  // 2. Fetch profile & role check
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role, is_approved")
    .eq("id", user.id)
    .single();

  if (profileError || !profile || !profile.is_approved) {
    return {
      success: false,
      error: "Usuario no autorizado o pendiente de aprobación.",
    };
  }

  // Assistant role restriction
  if (profile.role === "assistant") {
    return {
      success: false,
      error: "No tienes permisos para modificar la configuración.",
    };
  }

  // Super Admin check for kill switch
  if (formData.is_app_active !== undefined && profile.role !== "super_admin") {
    const { data: currentSettings } = await supabase
      .from("accountant_settings")
      .select("is_app_active")
      .limit(1)
      .maybeSingle();

    const currentStatus = currentSettings?.is_app_active ?? true;
    if (formData.is_app_active !== currentStatus) {
      return {
        success: false,
        error:
          "Solo el Socio Principal (Super Admin) puede cambiar el estado de activación de la aplicación.",
      };
    }
  }

  // 3. Validate form data with schema
  const parsed = accountantSettingsSchema.safeParse(formData);
  if (!parsed.success) {
    return {
      success: false,
      error:
        parsed.error.issues[0]?.message ??
        "Datos de configuración del despacho inválidos.",
    };
  }
  const validated = parsed.data;

  // 4. Singleton management in accountant_settings table
  const { data: existing, error: fetchError } = await supabase
    .from("accountant_settings")
    .select("id")
    .limit(1)
    .maybeSingle();

  if (fetchError) {
    return {
      success: false,
      error: `Error al consultar la configuración actual: ${fetchError.message}`,
    };
  }

  if (existing) {
    // Update existing singleton row
    const updatePayload: Database["public"]["Tables"]["accountant_settings"]["Update"] = {
      name: validated.name,
      cpc: validated.cpc,
      address: validated.address?.trim() || null,
      phone: validated.phone?.trim() || null,
      email: validated.email?.trim() || null,
    };

    // Only update is_app_active if authorized super_admin provided a value
    if (profile.role === "super_admin" && validated.is_app_active !== undefined) {
      updatePayload.is_app_active = validated.is_app_active;
    }

    const { error: updateError } = await supabase
      .from("accountant_settings")
      .update(updatePayload)
      .eq("id", existing.id);

    if (updateError) {
      return {
        success: false,
        error: `Error al guardar cambios: ${updateError.message}`,
      };
    }
  } else {
    // Insert new singleton row
    const insertPayload: Database["public"]["Tables"]["accountant_settings"]["Insert"] = {
      name: validated.name,
      cpc: validated.cpc,
      address: validated.address?.trim() || null,
      phone: validated.phone?.trim() || null,
      email: validated.email?.trim() || null,
      is_app_active:
        profile.role === "super_admin"
          ? (validated.is_app_active ?? true)
          : true,
    };

    const { error: insertError } = await supabase
      .from("accountant_settings")
      .insert(insertPayload);

    if (insertError) {
      return {
        success: false,
        error: `Error al inicializar la configuración: ${insertError.message}`,
      };
    }
  }

  // 5. Revalidate cache
  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard");

  return { success: true };
}
