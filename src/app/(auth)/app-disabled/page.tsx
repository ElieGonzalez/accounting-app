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

export default function AppDisabledPage() {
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
            <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-destructive to-destructive/80 flex items-center justify-center shadow-lg shadow-destructive/20 border border-destructive/30">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-8 h-8 text-destructive-foreground"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
              </svg>
            </div>
          </div>

          <Card className="border-border/60 bg-card/90 backdrop-blur-xl shadow-xl">
            <CardHeader className="text-center space-y-2 pb-4">
              <CardTitle className="text-xl font-heading text-destructive">Aplicación Desactivada</CardTitle>
              <CardDescription className="text-base leading-relaxed text-muted-foreground">
                El sistema se encuentra temporalmente fuera de servicio por decisión
                del administrador.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-4 text-sm text-destructive">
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
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <div className="space-y-1">
                    <p className="font-medium">Mantenimiento en curso</p>
                    <p className="text-destructive/80">
                      La aplicación ha sido desactivada temporalmente. Por favor,
                      intenta nuevamente más tarde o contacta al administrador del sistema.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-center border-t border-border/40 pt-4">
              <Button
                id="disabled-logout"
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
