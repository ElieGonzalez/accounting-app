"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/database.types";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"] & {
  full_name?: string | null;
};
export type UserRole = Database["public"]["Tables"]["profiles"]["Row"]["role"];

export type UserActionResult = {
  success: boolean;
  error?: string;
};

/**
 * Toggle approval status of a user (approve or revoke access)
 */
export async function toggleUserApprovalAction(
  targetUserId: string,
  approved: boolean
): Promise<UserActionResult> {
  const supabase = await createClient();

  // 1. Check authenticated caller
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Sesión no válida o expirada." };
  }

  // 2. Check caller's profile & permissions
  const { data: callerProfile, error: callerError } = await supabase
    .from("profiles")
    .select("id, role, is_approved")
    .eq("id", user.id)
    .single();

  if (callerError || !callerProfile || !callerProfile.is_approved) {
    return { success: false, error: "Usuario no autorizado o sin aprobación." };
  }

  if (callerProfile.role !== "super_admin" && callerProfile.role !== "admin") {
    return {
      success: false,
      error: "Solo administradores pueden gestionar la aprobación de usuarios.",
    };
  }

  // Prevent self-revocation
  if (callerProfile.id === targetUserId && !approved) {
    return {
      success: false,
      error: "No puedes revocar tu propio acceso al sistema.",
    };
  }

  const adminClient = createAdminClient() ?? supabase;

  // 3. Fetch target user profile
  const { data: targetProfile, error: targetError } = await adminClient
    .from("profiles")
    .select("id, role, is_approved")
    .eq("id", targetUserId)
    .single();

  if (targetError || !targetProfile) {
    return { success: false, error: "Usuario a modificar no encontrado." };
  }

  // 4. Role hierarchy checks
  // Admin cannot modify a super_admin or another admin
  if (callerProfile.role === "admin") {
    if (targetProfile.role === "super_admin") {
      return {
        success: false,
        error: "Un administrador no tiene permisos sobre el Socio Principal.",
      };
    }
    if (targetProfile.role === "admin" && targetProfile.id !== callerProfile.id) {
      return {
        success: false,
        error: "Un administrador no puede modificar el estado de otro administrador.",
      };
    }
  }

  // 5. Update approval in Supabase
  const { error: updateError } = await adminClient
    .from("profiles")
    .update({ is_approved: approved })
    .eq("id", targetUserId);

  if (updateError) {
    return {
      success: false,
      error: `Error al actualizar el estado del usuario: ${updateError.message}`,
    };
  }

  revalidatePath("/dashboard/users");
  revalidatePath("/dashboard");
  return { success: true };
}

/**
 * Update the role of a user (super_admin, admin, assistant)
 */
export async function updateUserRoleAction(
  targetUserId: string,
  newRole: UserRole
): Promise<UserActionResult> {
  const supabase = await createClient();

  // 1. Check authenticated caller
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Sesión no válida o expirada." };
  }

  // 2. Check caller's profile & permissions
  const { data: callerProfile, error: callerError } = await supabase
    .from("profiles")
    .select("id, role, is_approved")
    .eq("id", user.id)
    .single();

  if (callerError || !callerProfile || !callerProfile.is_approved) {
    return { success: false, error: "Usuario no autorizado o sin aprobación." };
  }

  if (callerProfile.role !== "super_admin" && callerProfile.role !== "admin") {
    return {
      success: false,
      error: "Solo administradores pueden modificar roles de usuario.",
    };
  }

  // Prevent modifying own role
  if (callerProfile.id === targetUserId) {
    return {
      success: false,
      error: "No puedes modificar tu propio rol directamente.",
    };
  }

  const adminClient = createAdminClient() ?? supabase;

  // 3. Fetch target user profile
  const { data: targetProfile, error: targetError } = await adminClient
    .from("profiles")
    .select("id, role")
    .eq("id", targetUserId)
    .single();

  if (targetError || !targetProfile) {
    return { success: false, error: "Usuario a modificar no encontrado." };
  }

  // 4. Role hierarchy checks
  if (callerProfile.role === "admin") {
    // Admin cannot touch a super_admin
    if (targetProfile.role === "super_admin") {
      return {
        success: false,
        error: "Un administrador no puede modificar el rol del Socio Principal.",
      };
    }
    // Admin cannot promote anyone to super_admin or admin
    if (newRole === "super_admin" || newRole === "admin") {
      return {
        success: false,
        error: "Un administrador solo puede asignar roles inferiores (Asistente).",
      };
    }
  }

  // 5. Update role in Supabase
  const { error: updateError } = await adminClient
    .from("profiles")
    .update({ role: newRole })
    .eq("id", targetUserId);

  if (updateError) {
    return {
      success: false,
      error: `Error al actualizar el rol: ${updateError.message}`,
    };
  }

  revalidatePath("/dashboard/users");
  revalidatePath("/dashboard");
  return { success: true };
}
