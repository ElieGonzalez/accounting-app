"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

export const updateClientSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(1, "El nombre completo es requerido")
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s\-]+$/, "Solo letras, espacios y guiones"),
  document_id: z
    .string()
    .trim()
    .min(1, "El documento de identidad es requerido")
    .max(10, "Máximo 10 caracteres"),
  nationality: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (!v || v === "" ? null : v)),
  profession: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (!v || v === "" ? null : v)),
  role: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (!v || v === "" ? null : v)),
  company: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (!v || v === "" ? null : v)),
  address: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (!v || v === "" ? null : v)),
  phone: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (!v || v === "" ? null : v)),
});

export type UpdateClientInput = z.infer<typeof updateClientSchema>;

export type ClientActionResult = {
  success: boolean;
  error?: string;
};

export async function updateClient(
  id: string,
  formData: unknown
): Promise<ClientActionResult> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new Error("No autenticado. Sesión no encontrada.");
    }

    const parseResult = updateClientSchema.safeParse(formData);
    if (!parseResult.success) {
      return {
        success: false,
        error:
          parseResult.error.issues[0]?.message ||
          "Datos del cliente inválidos.",
      };
    }

    const validatedData = parseResult.data;

    const { error } = await supabase
      .from("clients")
      .update(validatedData)
      .eq("id", id);

    if (error) {
      return {
        success: false,
        error: error.message,
      };
    }

    revalidatePath("/dashboard/clients");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Error inesperado al actualizar cliente",
    };
  }
}
