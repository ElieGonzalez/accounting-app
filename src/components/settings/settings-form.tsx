"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  Building2,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Save,
  Loader2,
  AlertTriangle,
  Info,
} from "lucide-react";

import type { Tables } from "@/lib/database.types";
import {
  accountantSettingsSchema,
  type AccountantSettingsFormValues,
} from "@/lib/validations/settings";
import { updateAccountantSettings } from "@/app/actions/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

export type AccountantSettings = Tables<"accountant_settings">;

interface SettingsFormProps {
  initialSettings: AccountantSettings | null;
  isSuperAdmin: boolean;
  userRole: string;
}

export function SettingsForm({
  initialSettings,
  isSuperAdmin,
  userRole,
}: SettingsFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const form = useForm<AccountantSettingsFormValues>({
    resolver: zodResolver(accountantSettingsSchema),
    defaultValues: {
      name: initialSettings?.name ?? "",
      cpc: initialSettings?.cpc ?? "",
      address: initialSettings?.address ?? "",
      phone: initialSettings?.phone ?? "",
      email: initialSettings?.email ?? "",
      is_app_active: initialSettings?.is_app_active ?? true,
    },
  });

  const isAppActive = form.watch("is_app_active");
  const isAssistant = userRole === "assistant";

  async function onSubmit(values: AccountantSettingsFormValues) {
    if (isAssistant) {
      toast.error("Permiso denegado", {
        description: "Los asistentes no tienen autorización para modificar la configuración.",
      });
      return;
    }

    startTransition(async () => {
      try {
        const payload: AccountantSettingsFormValues = {
          ...values,
          is_app_active: isSuperAdmin ? values.is_app_active : undefined,
        };
        const result = await updateAccountantSettings(payload);

        if (result.success) {
          toast.success("Configuración guardada", {
            description: "Los datos del despacho y parámetros del sistema se han actualizado correctamente.",
          });
          router.refresh();
        } else {
          toast.error("Error al guardar configuración", {
            description: result.error ?? "Ocurrió un error inesperado al procesar la solicitud.",
          });
        }
      } catch {
        toast.error("Error de comunicación", {
          description: "No se pudo conectar con el servidor para guardar los cambios.",
        });
      }
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 max-w-4xl">
        {/* Assistant Notice if applicable */}
        {isAssistant && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-amber-800 dark:text-amber-200 flex items-start gap-3">
            <Info className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">Modo de Solo Lectura</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Tu rol actual es <strong>Asistente</strong>. Puedes visualizar los datos profesionales del despacho, pero no tienes permisos para modificarlos.
              </p>
            </div>
          </div>
        )}

        {/* Card 1: Datos Profesionales del Despacho */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-primary">
              <Building2 className="w-5 h-5" />
              <CardTitle>Datos Profesionales del Despacho</CardTitle>
            </div>
            <CardDescription>
              Información oficial del contador público que figurará en las certificaciones de ingresos y reportes contables emitidos.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre Completo del Contador</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej. Lcdo. Carlos Eduardo Mendoza"
                        disabled={isAssistant || isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Nombre y título profesional tal como debe aparecer en el membrete.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="cpc"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Número de Colegiatura (CPC)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej. 74829"
                        disabled={isAssistant || isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Número de colegiado en el Colegio de Contadores Públicos.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Dirección del Despacho</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ej. Av. Francisco de Miranda, Centro Lido, Torre B, Piso 5, Chacao, Caracas"
                      disabled={isAssistant || isPending}
                      value={field.value ?? ""}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormDescription>
                    Domicilio fiscal o dirección física de la oficina contable.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Teléfono de Contacto</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej. +58 412-3456789"
                        disabled={isAssistant || isPending}
                        value={field.value ?? ""}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormDescription>
                      Teléfono de contacto para verificación o comunicaciones.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Correo Electrónico de Contacto</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="Ej. despacho.contable@ejemplo.com"
                        disabled={isAssistant || isPending}
                        value={field.value ?? ""}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormDescription>
                      Correo electrónico institucional o profesional.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Control de Acceso y Estado del Sistema (Kill Switch) - Only visible to super_admin */}
        {isSuperAdmin && (
          <Card className={isAppActive ? "border-border" : "border-destructive/40 bg-destructive/5"}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-primary">
                  {isAppActive ? (
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <ShieldAlert className="w-5 h-5 text-destructive" />
                  )}
                  <CardTitle>Control de Disponibilidad del Sistema</CardTitle>
                </div>
                <Badge
                  variant={isAppActive ? "outline" : "destructive"}
                  className={
                    isAppActive
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "border-destructive/30 bg-destructive/10 text-destructive"
                  }
                >
                  {isAppActive ? "Sistema Activo" : "Sistema Inactivo"}
                </Badge>
              </div>
              <CardDescription>
                Controla la disponibilidad global del sistema. Al desactivarlo, los usuarios regulares son redirigidos a la pantalla de servicio deshabilitado.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="is_app_active"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 shadow-2xs">
                    <div className="space-y-1 pr-4">
                      <FormLabel className="text-base font-medium">
                        Disponibilidad de la Plataforma
                      </FormLabel>
                      <FormDescription>
                        {field.value
                          ? "La plataforma se encuentra completamente disponible para todos los usuarios autorizados."
                          : "La plataforma está bloqueada para todos los usuarios regulares (asistentes y contadores). Solo el Socio Principal puede iniciar sesión."}
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value ?? true}
                        onCheckedChange={field.onChange}
                        disabled={isPending}
                        aria-label="Interruptor de activación del sistema"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              {!isAppActive && (
                <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>Atención:</strong> La aplicación está actualmente deshabilitada. Ningún asistente o contador podrá acceder hasta que vuelvas a activarla.
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Submit Actions */}
        {!isAssistant && (
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="submit"
              disabled={isPending}
              className="min-w-[180px]"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando cambios...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Guardar Configuración
                </>
              )}
            </Button>
          </div>
        )}
      </form>
    </Form>
  );
}
