import { z } from "zod";

export const accountantSettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre del contador es requerido")
    .max(100, "Máximo 100 caracteres"),
  cpc: z
    .string()
    .trim()
    .min(1, "El número CPC es requerido")
    .max(20, "Máximo 20 caracteres"),
  address: z
    .string()
    .trim()
    .max(255, "Máximo 255 caracteres")
    .optional(),
  phone: z
    .string()
    .trim()
    .max(50, "Máximo 50 caracteres")
    .optional(),
  email: z
    .string()
    .trim()
    .email("Correo de contacto inválido")
    .or(z.literal(""))
    .optional(),
  is_app_active: z.boolean().optional(),
});

export type AccountantSettingsFormValues = z.infer<typeof accountantSettingsSchema>;

