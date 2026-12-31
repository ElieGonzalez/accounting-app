"use client";

import { useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  CheckCircle2,
  UserX,
  UserCheck,
  ShieldAlert,
  ShieldCheck,
  Shield,
  Clock,
  Users,
  ShieldBan,
  Filter,
} from "lucide-react";
import { toast } from "sonner";

import type { ProfileRow, UserRole } from "@/app/actions/users";
import {
  toggleUserApprovalAction,
  updateUserRoleAction,
} from "@/app/actions/users";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface UsersManagementProps {
  initialProfiles: ProfileRow[];
  currentUserId: string;
  currentUserRole: UserRole;
}

const roleLabels: Record<string, string> = {
  super_admin: "Socio Principal",
  admin: "Contador Jefe",
  assistant: "Asistente",
};

const roleColors: Record<string, string> = {
  super_admin: "bg-primary/10 text-primary border-primary/20",
  admin: "bg-accent/10 text-accent border-accent/20",
  assistant: "bg-muted text-muted-foreground border-border/40",
};

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  try {
    const d = dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`;
    return new Date(d).toLocaleDateString("es-VE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

export function UsersManagement({
  initialProfiles,
  currentUserId,
  currentUserRole,
}: UsersManagementProps) {
  const router = useRouter();
  const [profiles, setProfiles] = useState<ProfileRow[]>(initialProfiles);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<"all" | "pending" | "approved">("all");
  const [isPending, startTransition] = useTransition();

  // Dialog states
  const [revokeTarget, setRevokeTarget] = useState<ProfileRow | null>(null);
  const [roleTarget, setRoleTarget] = useState<ProfileRow | null>(null);
  const [selectedRole, setSelectedRole] = useState<UserRole>("assistant");

  // Filter profiles based on search and tab
  const filteredProfiles = useMemo(() => {
    return profiles.filter((p) => {
      // Tab filter
      if (filterTab === "pending" && p.is_approved) return false;
      if (filterTab === "approved" && !p.is_approved) return false;

      // Search query
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        p.email?.toLowerCase().includes(q) ||
        p.full_name?.toLowerCase().includes(q) ||
        p.role?.toLowerCase().includes(q) ||
        roleLabels[p.role]?.toLowerCase().includes(q)
      );
    });
  }, [profiles, filterTab, searchQuery]);

  // Counts
  const totalCount = profiles.length;
  const pendingCount = profiles.filter((p) => !p.is_approved).length;
  const approvedCount = profiles.filter((p) => p.is_approved).length;

  // Check if current user can manage target
  function canManage(target: ProfileRow) {
    if (target.id === currentUserId) return false;
    if (currentUserRole === "super_admin") return true;
    if (currentUserRole === "admin") {
      return target.role !== "super_admin" && target.role !== "admin";
    }
    return false;
  }

  // Handle direct approval
  function handleApprove(profile: ProfileRow) {
    startTransition(async () => {
      try {
        const result = await toggleUserApprovalAction(profile.id, true);
        if (!result.success) {
          toast.error("Error de aprobación", { description: result.error });
          return;
        }

        setProfiles((prev) =>
          prev.map((p) => (p.id === profile.id ? { ...p, is_approved: true } : p))
        );
        toast.success("Usuario aprobado exitosamente", {
          description: `${profile.full_name || profile.email} ya puede acceder al sistema.`,
        });
        router.refresh();
      } catch (err: unknown) {
        toast.error("Error inesperado", {
          description: err instanceof Error ? err.message : "Error al procesar la aprobación.",
        });
      }
    });
  }

  // Handle revoke confirmation
  function handleConfirmRevoke() {
    if (!revokeTarget) return;
    const target = revokeTarget;

    startTransition(async () => {
      try {
        const result = await toggleUserApprovalAction(target.id, false);
        if (!result.success) {
          toast.error("Error al revocar acceso", { description: result.error });
          return;
        }

        setProfiles((prev) =>
          prev.map((p) => (p.id === target.id ? { ...p, is_approved: false } : p))
        );
        toast.success("Acceso revocado exitosamente", {
          description: `Se suspendió el acceso a ${target.full_name || target.email}.`,
        });
        setRevokeTarget(null);
        router.refresh();
      } catch (err: unknown) {
        toast.error("Error inesperado", {
          description: err instanceof Error ? err.message : "Error al revocar el acceso.",
        });
      }
    });
  }

  // Handle role change confirmation
  function handleConfirmRoleChange() {
    if (!roleTarget) return;
    const target = roleTarget;

    startTransition(async () => {
      try {
        const result = await updateUserRoleAction(target.id, selectedRole);
        if (!result.success) {
          toast.error("Error al actualizar rol", { description: result.error });
          return;
        }

        setProfiles((prev) =>
          prev.map((p) => (p.id === target.id ? { ...p, role: selectedRole } : p))
        );
        toast.success("Rol actualizado con éxito", {
          description: `${target.full_name || target.email} ahora tiene el rol ${roleLabels[selectedRole]}.`,
        });
        setRoleTarget(null);
        router.refresh();
      } catch (err: unknown) {
        toast.error("Error inesperado", {
          description: err instanceof Error ? err.message : "Error al actualizar el rol.",
        });
      }
    });
  }

  function openRoleModal(profile: ProfileRow) {
    setRoleTarget(profile);
    setSelectedRole(profile.role);
  }

  return (
    <div className="space-y-6">
      {/* Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border/40 shadow-sm bg-card/60 backdrop-blur-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Total Registrados
            </CardTitle>
            <Users className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-heading text-foreground">
              {totalCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Cuentas registradas en Supabase
            </p>
          </CardContent>
        </Card>

        <Card className={`border-border/40 shadow-sm backdrop-blur-xs ${pendingCount > 0 ? "bg-amber-500/5 border-amber-500/30" : "bg-card/60"}`}>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Pendientes de Aprobación
            </CardTitle>
            <Clock className={`w-4 h-4 ${pendingCount > 0 ? "text-amber-500" : "text-muted-foreground"}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold font-heading ${pendingCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-foreground"}`}>
              {pendingCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {pendingCount === 1 ? "1 usuario requiere revisión" : `${pendingCount} usuarios requieren revisión`}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/40 shadow-sm bg-card/60 backdrop-blur-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Usuarios Aprobados
            </CardTitle>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-heading text-emerald-600 dark:text-emerald-400">
              {approvedCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Con acceso activo al despacho
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/40 shadow-sm bg-card/60 backdrop-blur-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Tu Nivel de Acceso
            </CardTitle>
            <Shield className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold font-heading text-primary">
              {roleLabels[currentUserRole] ?? currentUserRole}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {currentUserRole === "super_admin"
                ? "Control total de roles y aprobaciones"
                : "Gestión de asistentes del despacho"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="border-border/40 shadow-sm bg-card/80 backdrop-blur-xs">
        <CardHeader className="pb-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-xl font-heading">
                Directorio y Aprobaciones
              </CardTitle>
              <CardDescription>
                Supervisa el estado de cada cuenta y autoriza el acceso a la plataforma contable
              </CardDescription>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg border border-border/40">
              <button
                type="button"
                onClick={() => setFilterTab("all")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  filterTab === "all"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Todos ({totalCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterTab("pending")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 ${
                  filterTab === "pending"
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Pendientes
                {pendingCount > 0 && (
                  <span className="inline-flex items-center justify-center px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500 text-white">
                    {pendingCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setFilterTab("approved")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  filterTab === "approved"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Aprobados ({approvedCount})
              </button>
            </div>
          </div>

          {/* Search bar */}
          <div className="pt-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre, correo electrónico o rol..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-background/50 border-border/60 max-w-md h-9 text-sm"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {filteredProfiles.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-base font-medium text-foreground">
                No se encontraron usuarios
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {searchQuery
                  ? "Intenta modificar el término de búsqueda."
                  : filterTab === "pending"
                  ? "¡Excelente! No hay usuarios pendientes de aprobación."
                  : "No hay usuarios registrados en esta categoría."}
              </p>
            </div>
          ) : (
            <div className="rounded-md border border-border/40 overflow-hidden">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <TableHead className="w-[300px]">Usuario</TableHead>
                    <TableHead>Rol Actual</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Fecha de Registro</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProfiles.map((p) => {
                    const isSelf = p.id === currentUserId;
                    const canManageUser = canManage(p);

                    return (
                      <TableRow key={p.id} className="hover:bg-muted/30">
                        {/* User info */}
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8 border border-primary/30">
                              <AvatarFallback className="bg-primary/10 text-primary text-xs font-heading font-bold">
                                {(p.full_name || p.email)?.charAt(0).toUpperCase() ?? "U"}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-medium text-sm text-foreground truncate">
                                  {p.full_name || p.email}
                                </span>
                                {isSelf && (
                                  <Badge
                                    variant="outline"
                                    className="text-[10px] py-0 px-1.5 bg-primary/10 text-primary border-primary/30"
                                  >
                                    Tú
                                  </Badge>
                                )}
                              </div>
                              {p.full_name && (
                                <p className="text-[11px] text-muted-foreground truncate">
                                  {p.email}
                                </p>
                              )}
                              <p className="text-[10px] text-muted-foreground/60 font-mono truncate">
                                {p.id}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        {/* Role */}
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={`text-xs font-medium ${roleColors[p.role] ?? "bg-muted"}`}
                          >
                            {roleLabels[p.role] ?? p.role}
                          </Badge>
                        </TableCell>

                        {/* Status */}
                        <TableCell>
                          {p.is_approved ? (
                            <Badge
                              variant="outline"
                              className="text-xs font-medium bg-emerald-500/10 text-emerald-600 border-emerald-500/25 dark:text-emerald-400 gap-1"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Aprobado
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-xs font-medium bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300 gap-1 font-semibold"
                            >
                              <Clock className="w-3 h-3" />
                              Pendiente
                            </Badge>
                          )}
                        </TableCell>

                        {/* Date */}
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDate(p.created_at)}
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="text-right">
                          {isSelf ? (
                            <span className="text-xs text-muted-foreground italic">
                              Sesión actual
                            </span>
                          ) : !canManageUser ? (
                            <span className="text-xs text-muted-foreground italic">
                              Sin permisos
                            </span>
                          ) : (
                            <div className="flex items-center justify-end gap-2">
                              {/* Change role button */}
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isPending}
                                onClick={() => openRoleModal(p)}
                                className="h-8 text-xs px-2.5 hover:bg-muted"
                              >
                                Rol
                              </Button>

                              {/* Toggle approval button */}
                              {!p.is_approved ? (
                                <Button
                                  size="sm"
                                  disabled={isPending}
                                  onClick={() => handleApprove(p)}
                                  className="h-8 text-xs px-3 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs gap-1.5"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  Aprobar
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={isPending}
                                  onClick={() => setRevokeTarget(p)}
                                  className="h-8 text-xs px-2.5 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive gap-1.5"
                                >
                                  <UserX className="w-3.5 h-3.5" />
                                  Revocar
                                </Button>
                              )}
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Revoke Confirmation Dialog */}
      <Dialog
        open={revokeTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isPending) setRevokeTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <div className="w-10 h-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-2">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <DialogTitle>¿Revocar acceso al sistema?</DialogTitle>
            <DialogDescription>
              El usuario <strong>{revokeTarget?.full_name ? `${revokeTarget.full_name} (${revokeTarget.email})` : revokeTarget?.email}</strong> perderá el acceso inmediato al sistema y será redirigido a la pantalla de espera hasta que sea aprobado nuevamente.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setRevokeTarget(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isPending}
              onClick={handleConfirmRevoke}
            >
              {isPending ? "Revocando..." : "Confirmar Revocación"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Role Change Dialog */}
      <Dialog
        open={roleTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isPending) setRoleTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-2">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <DialogTitle>Cambiar Rol de Usuario</DialogTitle>
            <DialogDescription>
              Ajusta los privilegios para <strong>{roleTarget?.full_name ? `${roleTarget.full_name} (${roleTarget.email})` : roleTarget?.email}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Selecciona el nuevo rol:
              </label>
              <div className="grid gap-2">
                {currentUserRole === "super_admin" && (
                  <>
                    <label
                      className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedRole === "super_admin"
                          ? "border-primary bg-primary/5"
                          : "border-border/60 hover:bg-muted/40"
                      }`}
                    >
                      <input
                        type="radio"
                        name="userRole"
                        value="super_admin"
                        checked={selectedRole === "super_admin"}
                        onChange={() => setSelectedRole("super_admin")}
                        className="mt-1"
                      />
                      <div>
                        <div className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                          Socio Principal
                          <Badge variant="outline" className="text-[10px] py-0 px-1 bg-primary/10 text-primary border-primary/20">
                            super_admin
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Acceso total e irrestricto al sistema, activación global y gestión de todos los usuarios.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedRole === "admin"
                          ? "border-primary bg-primary/5"
                          : "border-border/60 hover:bg-muted/40"
                      }`}
                    >
                      <input
                        type="radio"
                        name="userRole"
                        value="admin"
                        checked={selectedRole === "admin"}
                        onChange={() => setSelectedRole("admin")}
                        className="mt-1"
                      />
                      <div>
                        <div className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                          Contador Jefe
                          <Badge variant="outline" className="text-[10px] py-0 px-1 bg-accent/10 text-accent border-accent/20">
                            admin
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Gestión contable completa, aprobación de nuevos asistentes y emisión de reportes.
                        </p>
                      </div>
                    </label>
                  </>
                )}

                <label
                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    selectedRole === "assistant"
                      ? "border-primary bg-primary/5"
                      : "border-border/60 hover:bg-muted/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="userRole"
                    value="assistant"
                    checked={selectedRole === "assistant"}
                    onChange={() => setSelectedRole("assistant")}
                    className="mt-1"
                  />
                  <div>
                    <div className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                      Asistente
                      <Badge variant="outline" className="text-[10px] py-0 px-1 bg-muted text-muted-foreground border-border/40">
                        assistant
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Creación de clientes, generación de reportes y certificaciones ordinarias.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setRoleTarget(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={isPending || selectedRole === roleTarget?.role}
              onClick={handleConfirmRoleChange}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {isPending ? "Actualizando..." : "Guardar Rol"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
