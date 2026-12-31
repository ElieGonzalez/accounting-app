"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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

const registerSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, "Ingresa tu nombre y apellido")
      .max(80, "Máximo 80 caracteres")
      .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, "Solo letras y espacios"),
    email: z.string().email("Ingresa un email válido"),
    password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
    confirmPassword: z.string().min(6, "Confirma tu contraseña"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const supabase = createClient();

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(data: RegisterFormValues) {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            full_name: data.full_name,
          },
        },
      });

      if (error) {
        toast.error("Error al registrarse", {
          description: error.message,
        });
        return;
      }

      setIsRegistered(true);
      toast.success("¡Registro exitoso!");
    } catch {
      toast.error("Error inesperado", {
        description: "Intenta de nuevo más tarde",
      });
    } finally {
      setIsLoading(false);
    }
  }

  if (isRegistered) {
    return (
      <div className="space-y-6">
        {/* Logo / Brand */}
        <div className="text-center space-y-2">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-accent to-accent/80 flex items-center justify-center shadow-lg shadow-accent/20 border border-accent/30">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-7 h-7 text-accent-foreground"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
        </div>

        <Card className="border-border/60 bg-card/90 backdrop-blur-xl shadow-xl">
          <CardHeader className="text-center space-y-2 pb-4">
            <CardTitle className="text-xl font-heading text-accent">¡Registro Exitoso!</CardTitle>
            <CardDescription className="text-base leading-relaxed text-muted-foreground">
              Tu cuenta ha sido creada correctamente. Sin embargo, un{" "}
              <span className="font-semibold text-foreground">administrador</span>{" "}
              debe aprobar tu acceso antes de que puedas operar en el sistema.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg bg-primary/10 border border-primary/20 p-4 text-sm text-primary">
              <div className="flex gap-3">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-5 h-5 mt-0.5 shrink-0"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <p>
                  Tu cuenta se encuentra en estado <strong>pendiente de aprobación</strong>.
                  Recibirás acceso una vez que un administrador lo autorice.
                </p>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-center border-t border-border/40 pt-4">
            <Link href="/login">
              <Button
                variant="ghost"
                className="text-accent hover:text-accent/80 hover:bg-accent/10 transition-colors"
              >
                ← Volver al Login
              </Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Logo / Brand */}
      <div className="text-center space-y-2">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg shadow-primary/20 border border-primary/30">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-7 h-7 text-primary-foreground"
          >
            <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
            <path d="M14 2v4a2 2 0 0 0 2 2h4" />
            <path d="M10 18v-4" />
            <path d="M14 18v-2" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold tracking-tight font-heading text-primary">Asesores Financieros OG</h1>
        <p className="text-sm text-muted-foreground">Gestión Contable</p>
      </div>

      {/* Register Card */}
      <Card className="border-border/60 bg-card/90 backdrop-blur-xl shadow-xl">
        <CardHeader className="space-y-1 pb-4 text-center">
          <CardTitle className="text-xl font-heading text-primary">Crear Cuenta</CardTitle>
          <CardDescription>
            Completa el formulario para solicitar acceso al sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="full_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-muted-foreground font-medium">Nombre y Apellido</FormLabel>
                    <FormControl>
                      <Input
                        id="register-fullname"
                        placeholder="Ej. María González"
                        type="text"
                        autoComplete="name"
                        disabled={isLoading}
                        className="bg-background/50 border-border/60 focus:border-primary/50 transition-colors"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-muted-foreground font-medium">Email</FormLabel>
                    <FormControl>
                      <Input
                        id="register-email"
                        placeholder="tu@email.com"
                        type="email"
                        autoComplete="email"
                        disabled={isLoading}
                        className="bg-background/50 border-border/60 focus:border-primary/50 transition-colors"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-muted-foreground font-medium">Contraseña</FormLabel>
                    <FormControl>
                      <PasswordInput
                        id="register-password"
                        placeholder="••••••••"
                        autoComplete="new-password"
                        disabled={isLoading}
                        className="bg-background/50 border-border/60 focus:border-primary/50 transition-colors"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-muted-foreground font-medium">Confirmar Contraseña</FormLabel>
                    <FormControl>
                      <PasswordInput
                        id="register-confirm-password"
                        placeholder="••••••••"
                        autoComplete="new-password"
                        disabled={isLoading}
                        className="bg-background/50 border-border/60 focus:border-primary/50 transition-colors"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                id="register-submit"
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 mt-2"
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Registrando...
                  </span>
                ) : (
                  "Crear Cuenta"
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="flex justify-center border-t border-border/40 pt-4">
          <p className="text-sm text-muted-foreground">
            ¿Ya tienes cuenta?{" "}
            <Link
              href="/login"
              className="font-medium text-accent hover:text-accent/80 transition-colors underline-offset-4 hover:underline"
            >
              Inicia sesión
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
