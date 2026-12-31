"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { toast } from "sonner";

const clientSchema = z.object({
  full_name: z.string().min(1, "El nombre completo es requerido").regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s\-]+$/, "Solo letras, espacios y guiones"),
  document_id: z.string().min(1, "El documento de identidad es requerido").max(10, "Máximo 10 caracteres"),
  nationality: z.string().optional(),
  profession: z.string().optional(),
  role: z.string().optional(),
  company: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
});

type ClientFormValues = z.infer<typeof clientSchema>;

export default function NewClientPage() {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      full_name: "",
      document_id: "",
      nationality: "Venezolano(a)",
      profession: "",
      role: "",
      company: "",
      address: "",
      phone: "",
    },
  });

  async function onSubmit(data: ClientFormValues) {
    setIsLoading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      
      if (!userData.user) {
        toast.error("Sesión expirada");
        return;
      }

      const { error } = await supabase
        .from("clients")
        .insert({
          ...data,
          created_by: userData.user.id,
        });

      if (error) {
        // If it's an RLS error, it usually returns 42501 code
        if (error.code === '42501') {
           throw new Error("Permiso denegado: Necesitas configurar las políticas RLS para esta tabla.");
        }
        throw new Error(error.message);
      }

      toast.success("¡Cliente registrado exitosamente!");
      router.push("/dashboard/clients");
      router.refresh();
    } catch (error) {
      toast.error("Error al registrar el cliente", {
        description: error instanceof Error ? error.message : "Intenta de nuevo",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-heading text-primary">Nuevo Cliente</h1>
        <p className="text-muted-foreground mt-1 font-medium">
          Registra un nuevo cliente en el directorio para generar sus documentos
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card className="border-ledger bg-card/90 backdrop-blur-sm shadow-sm">
            <CardHeader className="border-b border-border/40 pb-4 bg-muted/20">
              <CardTitle className="font-heading text-xl text-primary">Datos Personales</CardTitle>
              <CardDescription className="text-muted-foreground font-medium">
                Información básica y de contacto del cliente
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="full_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre Completo *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ej: Juan Pérez"
                          className="bg-background/50"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="document_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cédula / RIF *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ej: V-12345678"
                          className="bg-background/50"
                          maxLength={10}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="nationality"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nacionalidad</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ej: Venezolano(a)"
                          className="bg-background/50"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Teléfono</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ej: 0414-1234567"
                          className="bg-background/50"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="profession"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Profesión / Oficio</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ej: Ingeniero en Computación"
                          className="bg-background/50"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cargo que Ocupa</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ej: Director General"
                          className="bg-background/50"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Empresa donde labora (Opcional)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej: Tech Solutions C.A."
                        className="bg-background/50"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dirección</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Ej: Urb. Los Palos Grandes, Caracas..."
                        className="bg-background/50 resize-none min-h-[80px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              className="border-primary/20 text-primary hover:bg-primary/10 transition-colors"
              onClick={() => router.back()}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 min-w-[150px]"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Guardando...
                </span>
              ) : (
                "Guardar Cliente"
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
