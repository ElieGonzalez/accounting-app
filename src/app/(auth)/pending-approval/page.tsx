"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function PendingApprovalPage() {
  const router = useRouter();
  const supabase = createClient();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-background">
      {/* Vintage Paper / Ledger Background */}
      <div className="absolute inset-0 bg-paper-texture opacity-50" />
      <div className="absolute inset-0 bg-ledger-texture opacity-30" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-transparent to-black/80 opacity-60 pointer-events-none" />

      <div className="relative z-10 w-full max-w-md px-4">
        <div className="space-y-6">
          {/* Icon */}
          <div className="text-center">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg shadow-primary/20 border border-primary/30">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-8 h-8 text-primary-foreground"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
          </div>

          <Card className="border-border/60 bg-card/90 backdrop-blur-xl shadow-xl">
            <CardHeader className="text-center space-y-2 pb-4">
              <CardTitle className="text-xl font-heading text-primary">Aprobación Pendiente</CardTitle>
              <CardDescription className="text-base leading-relaxed text-muted-foreground">
                Tu cuenta ha sido creada exitosamente, pero aún no ha sido aprobada
                por un administrador.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg bg-accent/10 border border-accent/20 p-4 text-sm text-accent">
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
                  <div className="space-y-1">
                    <p className="font-medium">Esperando autorización</p>
                    <p className="text-accent/80">
                      Un administrador revisará tu solicitud y habilitará tu acceso.
                      Por favor, contacta a tu supervisor si necesitas acceso inmediato.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-center border-t border-border/40 pt-4">
              <Button
                id="pending-logout"
                variant="ghost"
                onClick={handleLogout}
                className="text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              >
                Cerrar Sesión
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
