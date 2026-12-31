"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Search, FileText, Edit, X } from "lucide-react";
import { toast } from "sonner";

import type { Tables } from "@/lib/database.types";
import { updateClient } from "@/app/actions/clients";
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

type Client = Tables<"clients">;

interface ClientsDirectoryProps {
  initialClients: Client[];
}

const clientEditSchema = z.object({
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
  nationality: z.string().trim().optional(),
  profession: z.string().trim().optional(),
  role: z.string().trim().optional(),
  company: z.string().trim().optional(),
  address: z.string().trim().optional(),
  phone: z.string().trim().optional(),
});

type ClientEditFormValues = z.infer<typeof clientEditSchema>;

export function ClientsDirectory({ initialClients }: ClientsDirectoryProps) {
  const [clients, setClients] = useState<Client[]>(initialClients);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync state if initialClients change
  useEffect(() => {
    setClients(initialClients);
  }, [initialClients]);

  const form = useForm<ClientEditFormValues>({
    resolver: zodResolver(clientEditSchema),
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

  // Populate edit form whenever editingClient changes
  useEffect(() => {
    if (editingClient) {
      form.reset({
        full_name: editingClient.full_name || "",
        document_id: editingClient.document_id || "",
        nationality: editingClient.nationality || "Venezolano(a)",
        profession: editingClient.profession || "",
        role: editingClient.role || "",
        company: editingClient.company || "",
        address: editingClient.address || "",
        phone: editingClient.phone || "",
      });
    }
  }, [editingClient, form]);

  // Real-time filtering by full_name, document_id, or phone
  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        c.document_id.toLowerCase().includes(q) ||
        (c.phone && c.phone.toLowerCase().includes(q))
    );
  }, [clients, searchQuery]);

  async function handleEditSubmit(values: ClientEditFormValues) {
    if (!editingClient) return;

    setIsSubmitting(true);
    try {
      const result = await updateClient(editingClient.id, values);

      if (!result.success) {
        toast.error("Error al actualizar cliente", {
          description: result.error || "Ocurrió un error inesperado",
        });
        return;
      }

      // Optimistically update local client state
      setClients((prev) =>
        prev.map((c) =>
          c.id === editingClient.id
            ? {
                ...c,
                full_name: values.full_name,
                document_id: values.document_id,
                nationality: values.nationality || null,
                profession: values.profession || null,
                role: values.role || null,
                company: values.company || null,
                address: values.address || null,
                phone: values.phone || null,
              }
            : c
        )
      );

      toast.success("Cliente actualizado exitosamente");
      setEditingClient(null);
    } catch (error) {
      toast.error("Error inesperado", {
        description:
          error instanceof Error ? error.message : "Intenta nuevamente",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Card className="border-ledger bg-card/90 backdrop-blur-sm shadow-sm">
        <CardHeader className="border-b border-border/40 pb-4 bg-muted/20">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="font-heading text-xl text-primary">
                Listado de Clientes
              </CardTitle>
              <CardDescription className="text-muted-foreground font-medium">
                {filteredClients.length} de {clients.length} cliente(s)
                {searchQuery ? " filtrado(s)" : " registrado(s)"}
              </CardDescription>
            </div>
            {/* Real-time search bar */}
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre, cédula o teléfono..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-9 bg-background/60 border-input text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredClients.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-muted-foreground gap-2 italic bg-ledger-texture bg-opacity-20">
              <Search className="w-10 h-10 opacity-40" />
              <p>
                {clients.length === 0
                  ? "El directorio se encuentra vacío"
                  : "No se encontraron clientes que coincidan con la búsqueda"}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow className="border-border/60 hover:bg-transparent">
                    <TableHead className="font-heading font-bold text-muted-foreground uppercase text-xs tracking-wider">
                      Nombre
                    </TableHead>
                    <TableHead className="font-heading font-bold text-muted-foreground uppercase text-xs tracking-wider">
                      Cédula/RIF
                    </TableHead>
                    <TableHead className="font-heading font-bold text-muted-foreground uppercase text-xs tracking-wider">
                      Profesión
                    </TableHead>
                    <TableHead className="font-heading font-bold text-muted-foreground uppercase text-xs tracking-wider">
                      Empresa
                    </TableHead>
                    <TableHead className="font-heading font-bold text-muted-foreground uppercase text-xs tracking-wider">
                      Teléfono
                    </TableHead>
                    <TableHead className="text-right font-heading font-bold text-muted-foreground uppercase text-xs tracking-wider">
                      Acciones
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredClients.map((client) => (
                    <TableRow key={client.id}>
                      <TableCell className="font-medium">
                        {client.full_name}
                      </TableCell>
                      <TableCell className="font-mono text-muted-foreground">
                        {client.document_id}
                      </TableCell>
                      <TableCell>{client.profession ?? "—"}</TableCell>
                      <TableCell>{client.company ?? "—"}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {client.phone ?? "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/dashboard/reports/new?client_id=${client.id}`}
                          >
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1 text-primary border-primary/20 hover:bg-primary/10"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              Generar Reporte
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingClient(client)}
                            className="gap-1 text-muted-foreground hover:text-foreground"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            Editar
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* In-place Edit Modal */}
      <Dialog
        open={!!editingClient}
        onOpenChange={(open) => {
          if (!open) setEditingClient(null);
        }}
      >
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Cliente</DialogTitle>
            <DialogDescription>
              Modifica la información registrada de este cliente.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(handleEditSubmit)}
              className="space-y-4 py-2"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                          maxLength={10}
                          className="bg-background/50 font-mono"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="profession"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Profesión / Oficio</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ej: Abogado"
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
                          placeholder="Ej: Gerente"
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
                    <FormLabel>Empresa</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej: Inversiones C.A."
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
                        placeholder="Dirección del cliente..."
                        className="bg-background/50 resize-none min-h-[70px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingClient(null)}
                  disabled={isSubmitting}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="bg-primary hover:bg-primary/90 text-primary-foreground min-w-[130px]"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <svg
                        className="animate-spin h-4 w-4"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                        />
                      </svg>
                      Guardando...
                    </span>
                  ) : (
                    "Guardar Cambios"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
