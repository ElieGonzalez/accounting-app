"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/database.types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const incomeItemSchema = z.object({
  description: z.string().min(1, "Descripción requerida"),
  amount_bs: z.coerce.number().min(0, "Monto inválido"),
  amount_usd: z.coerce.number().min(0, "Monto inválido"),
});

const reportSchema = z
  .object({
    is_new_client: z.boolean(),
    client_id: z.string().optional(),
    new_client_name: z
      .string()
      .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s\-]+$/, "Solo letras, espacios y guiones")
      .optional()
      .or(z.literal("")),
    new_client_document: z
      .string()
      .max(10, "Máximo 10 caracteres")
      .optional()
      .or(z.literal("")),
    period_start: z.string().min(1, "Fecha de inicio requerida"),
    period_end: z.string().min(1, "Fecha de fin requerida"),
    target_entity: z.string().optional(),
    issue_city: z.string().optional(),
    issue_date: z.string().min(1, "Fecha de emisión requerida"),
    bcv_rate: z.coerce.number().positive("La tasa debe ser mayor a 0"),
    income_items: z
      .array(incomeItemSchema)
      .min(1, "Agrega al menos un ítem de ingreso")
      .max(5, "Máximo 5 conceptos de ingresos permitidos"),
  })
  .superRefine((data, ctx) => {
    if (data.is_new_client) {
      if (!data.new_client_name) {
        ctx.addIssue({
          path: ["new_client_name"],
          message: "Nombre del cliente requerido",
          code: "custom",
        });
      }
      if (!data.new_client_document) {
        ctx.addIssue({
          path: ["new_client_document"],
          message: "Cédula/RIF requerido",
          code: "custom",
        });
      }
    } else {
      if (!data.client_id) {
        ctx.addIssue({
          path: ["client_id"],
          message: "Selecciona un cliente de la lista",
          code: "custom",
        });
      }
    }
  });

type ReportFormValues = z.infer<typeof reportSchema>;

function NewReportForm() {
  const [clients, setClients] = useState<Tables<"clients">[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [bcvLoading, setBcvLoading] = useState(true);
  const [bcvSource, setBcvSource] = useState<string>("");
  const [activeTab, setActiveTab] = useState<string>("existing");

  const router = useRouter();
  const searchParams = useSearchParams();
  const clientIdParam = searchParams.get("client_id");
  const supabase = createClient();

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportSchema) as any,
    defaultValues: {
      is_new_client: false,
      client_id: clientIdParam || "",
      new_client_name: "",
      new_client_document: "",
      period_start: "",
      period_end: "",
      target_entity: "",
      issue_city: "",
      issue_date: new Date().toISOString().split("T")[0],
      bcv_rate: 0,
      income_items: [{ description: "", amount_bs: 0, amount_usd: 0 }],
    },
  });

  // Preselect client if client_id is present in URL
  useEffect(() => {
    if (clientIdParam) {
      form.setValue("client_id", clientIdParam);
      form.setValue("is_new_client", false);
      setActiveTab("existing");
    }
  }, [clientIdParam, form]);

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "income_items",
  });

  const bcvRate = form.watch("bcv_rate");
  const incomeItems = form.watch("income_items");

  // Calculate totals
  const totalBs = incomeItems.reduce(
    (sum, item) => sum + (Number(item.amount_bs) || 0),
    0
  );
  const totalUsd = bcvRate > 0 ? totalBs / bcvRate : 0;

  // Auto-calculate USD for each item when BCV rate changes
  const updateUsdAmounts = useCallback(() => {
    if (bcvRate > 0) {
      incomeItems.forEach((item, index) => {
        const usd = Number(item.amount_bs) / bcvRate;
        form.setValue(
          `income_items.${index}.amount_usd` as const,
          Math.round(usd * 100) / 100
        );
      });
    }
  }, [bcvRate, incomeItems, form]);

  // Fetch clients
  useEffect(() => {
    async function fetchClients() {
      const { data } = await supabase
        .from("clients")
        .select("*")
        .order("full_name");
      if (data) {
        setClients(data);
      }
    }
    fetchClients();
  }, [supabase]);

  // Fetch BCV rate
  useEffect(() => {
    async function fetchBcvRate() {
      setBcvLoading(true);
      try {
        const response = await fetch("/api/bcv-rate");
        const data = await response.json();
        if (data.rate) {
          form.setValue("bcv_rate", data.rate);
          setBcvSource(data.source);
          toast.success("Tasa BCV obtenida", {
            description: `Bs. ${data.rate} por USD — ${data.source}`,
          });
        } else {
          setBcvSource("manual");
          toast.info("Tasa BCV no disponible", {
            description: "Ingresa la tasa manualmente",
          });
        }
      } catch {
        setBcvSource("manual");
        toast.info("No se pudo conectar al servicio BCV", {
          description: "Ingresa la tasa manualmente",
        });
      } finally {
        setBcvLoading(false);
      }
    }
    fetchBcvRate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSubmit(data: ReportFormValues) {
    setIsLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        toast.error("Sesión expirada");
        router.push("/login");
        return;
      }

      // Call the generate-docx API with sanitized payload
      const response = await fetch("/api/generate-docx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          client_id: data.is_new_client || !data.client_id ? undefined : data.client_id,
          total_bs: totalBs,
          total_usd: Math.round(totalUsd * 100) / 100,
          created_by: user.id,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        if (error.message && error.message.includes("42501")) {
          throw new Error(
            "Permiso denegado: Recuerda configurar las políticas RLS para clientes y reportes en Supabase."
          );
        }
        throw new Error(error.error || error.message || "Error al generar el documento");
      }

      const result = await response.json();

      toast.success("¡Reporte generado exitosamente!", {
        description: data.is_new_client
          ? "El cliente y el documento han sido creados"
          : "El documento ha sido creado y almacenado",
      });

      // Redirect to reports list or download
      if (result.file_url) {
        window.open(result.file_url, "_blank");
      }
      router.push("/dashboard/reports");
      router.refresh();
    } catch (error) {
      toast.error("Error al generar el reporte", {
        description:
          error instanceof Error ? error.message : "Intenta de nuevo",
      });
    } finally {
      setIsLoading(false);
    }
  }

  function handleAmountBsChange(index: number, value: number) {
    form.setValue(`income_items.${index}.amount_bs` as const, value);
    if (bcvRate > 0) {
      const usd = value / bcvRate;
      form.setValue(
        `income_items.${index}.amount_usd` as const,
        Math.round(usd * 100) / 100
      );
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-heading text-primary">
          Nuevo Reporte
        </h1>
        <p className="text-muted-foreground mt-1 font-medium">
          Certificación de Ingresos — Completa los datos para asentar el
          documento
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Client Selection / Creation */}
          <Card className="border-ledger bg-card/90 backdrop-blur-sm shadow-sm">
            <CardHeader className="border-b border-border/40 pb-4 bg-muted/20">
              <CardTitle className="font-heading text-xl text-primary">
                Datos del Cliente
              </CardTitle>
              <CardDescription className="text-muted-foreground font-medium">
                Selecciona un cliente existente o registra uno nuevo
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs
                value={activeTab}
                onValueChange={(val) => {
                  setActiveTab(val);
                  form.setValue("is_new_client", val === "new");
                  form.clearErrors([
                    "client_id",
                    "new_client_name",
                    "new_client_document",
                  ]);
                }}
              >
                <TabsList className="grid w-full grid-cols-2 mb-6 bg-background/50">
                  <TabsTrigger value="existing">Cliente Existente</TabsTrigger>
                  <TabsTrigger value="new">Nuevo Cliente</TabsTrigger>
                </TabsList>

                <TabsContent value="existing" className="space-y-4">
                  <FormField
                    control={form.control}
                    name="client_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Seleccionar Cliente</FormLabel>
                        <Select
                          value={field.value || ""}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger
                              id="report-client"
                              className="bg-background/50"
                            >
                              <SelectValue placeholder="Busca y selecciona un cliente...">
                                {field.value
                                  ? (() => {
                                      const selectedClient = clients.find(
                                        (c) => c.id === field.value
                                      );
                                      return selectedClient
                                        ? `${selectedClient.full_name} — ${selectedClient.document_id}`
                                        : "Selecciona un cliente...";
                                    })()
                                  : "Busca y selecciona un cliente..."}
                              </SelectValue>
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {clients.map((client) => (
                              <SelectItem key={client.id} value={client.id}>
                                {client.full_name} — {client.document_id}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </TabsContent>

                <TabsContent value="new" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="new_client_name"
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
                      name="new_client_document"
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
                  <p className="text-sm text-muted-foreground">
                    Los demás datos del cliente (teléfono, dirección) se dejarán
                    vacíos y se podrán editar más adelante.
                  </p>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Period & Report Metadata */}
          <Card className="border-ledger bg-card/90 backdrop-blur-sm shadow-sm">
            <CardHeader className="border-b border-border/40 pb-4 bg-muted/20">
              <CardTitle className="font-heading text-xl text-primary">
                Parámetros del Reporte
              </CardTitle>
              <CardDescription className="text-muted-foreground font-medium">
                Define el período y detalles de emisión
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="period_start"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Período Inicio</FormLabel>
                      <FormControl>
                        <Input
                          id="report-period-start"
                          type="date"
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
                  name="period_end"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Período Fin</FormLabel>
                      <FormControl>
                        <Input
                          id="report-period-end"
                          type="date"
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
                  name="target_entity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Entidad Destino</FormLabel>
                      <FormControl>
                        <Input
                          id="report-target-entity"
                          placeholder="Ej: Banco Nacional de Crédito"
                          className="bg-background/50"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        A quién va dirigido el documento
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="issue_city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ciudad de Emisión</FormLabel>
                      <FormControl>
                        <Input
                          id="report-issue-city"
                          placeholder="Ej: Caracas"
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
                name="issue_date"
                render={({ field }) => (
                  <FormItem className="max-w-xs">
                    <FormLabel>Fecha de Emisión</FormLabel>
                    <FormControl>
                      <Input
                        id="report-issue-date"
                        type="date"
                        className="bg-background/50"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* BCV Rate */}
          <Card className="border-ledger bg-card/90 backdrop-blur-sm shadow-sm">
            <CardHeader className="border-b border-border/40 pb-4 bg-muted/20">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="font-heading text-xl text-primary">
                    Tasa BCV
                  </CardTitle>
                  <CardDescription className="text-muted-foreground font-medium">
                    Tasa de cambio del Banco Central de Venezuela
                  </CardDescription>
                </div>
                <Badge
                  variant="outline"
                  className={
                    bcvSource === "manual"
                      ? "border-destructive/30 text-destructive bg-destructive/5"
                      : "border-primary/30 text-primary bg-primary/5"
                  }
                >
                  {bcvLoading
                    ? "Consultando..."
                    : bcvSource === "manual"
                    ? "Manual"
                    : "Automática"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="bcv_rate"
                render={({ field }) => (
                  <FormItem className="max-w-xs">
                    <FormLabel>Tasa Bs/USD</FormLabel>
                    <FormControl>
                      <Input
                        id="report-bcv-rate"
                        type="number"
                        step="0.0001"
                        placeholder="Ej: 36.50"
                        className="bg-background/50"
                        disabled={bcvLoading}
                        {...field}
                        value={field.value === 0 ? "" : field.value}
                        onChange={(e) => {
                          const val =
                            e.target.value === ""
                              ? 0
                              : parseFloat(e.target.value);
                          field.onChange(val);
                          // Trigger USD recalculation
                          setTimeout(() => updateUsdAmounts(), 100);
                        }}
                      />
                    </FormControl>
                    <FormDescription>
                      {bcvSource && bcvSource !== "manual"
                        ? `Fuente: ${bcvSource}`
                        : "Ingresa la tasa manualmente si no se pudo obtener automáticamente"}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Income Items */}
          <Card className="border-ledger bg-card/90 backdrop-blur-sm shadow-sm">
            <CardHeader className="border-b border-border/40 pb-4 bg-muted/20">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="font-heading text-xl text-primary">
                    Ítems de Ingresos
                  </CardTitle>
                  <CardDescription className="text-muted-foreground font-medium">
                    Agrega los conceptos de ingresos a certificar (máximo 5)
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={fields.length >= 5}
                  onClick={() => {
                    if (fields.length >= 5) {
                      toast.warning("Límite alcanzado", {
                        description:
                          "El modelo de certificación de ingresos solo admite hasta 5 conceptos.",
                      });
                      return;
                    }
                    append({ description: "", amount_bs: 0, amount_usd: 0 });
                  }}
                  className="gap-1"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-4 h-4"
                  >
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  Agregar Concepto ({fields.length}/5)
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Alert banner when limit reached */}
              {fields.length >= 5 && (
                <div className="p-3 text-sm font-medium text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-md flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    Se ha alcanzado el límite máximo de 5 conceptos de ingreso permitido por la certificación.
                  </span>
                </div>
              )}

              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid grid-cols-1 md:grid-cols-[1fr_150px_150px_auto] gap-3 items-end p-4 rounded-lg bg-background/30 border border-border/30"
                >
                  <FormField
                    control={form.control}
                    name={`income_items.${index}.description`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={index > 0 ? "sr-only" : ""}>
                          Descripción
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Ej: Honorarios profesionales por asesoría contable"
                            className="bg-background/50 resize-none min-h-[40px]"
                            rows={1}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name={`income_items.${index}.amount_bs`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={index > 0 ? "sr-only" : ""}>
                          Monto (Bs)
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            className="bg-background/50"
                            {...field}
                            value={field.value === 0 ? "" : field.value}
                            onChange={(e) => {
                              const val =
                                e.target.value === ""
                                  ? 0
                                  : parseFloat(e.target.value);
                              field.onChange(val);
                              handleAmountBsChange(
                                index,
                                isNaN(val) ? 0 : val
                              );
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name={`income_items.${index}.amount_usd`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={index > 0 ? "sr-only" : ""}>
                          Monto (USD)
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            className="bg-background/50 text-muted-foreground"
                            readOnly
                            {...field}
                            value={field.value === 0 ? "" : field.value}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {fields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-4 h-4"
                      >
                        <path d="M3 6h18" />
                        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                      </svg>
                    </Button>
                  )}
                </div>
              ))}

              <Separator className="opacity-50" />

              {/* Totals */}
              <div className="flex flex-col md:flex-row md:justify-end gap-4">
                <div className="flex items-center gap-4 p-4 rounded-lg bg-card border border-border shadow-sm">
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
                      Total Bs.
                    </p>
                    <p className="text-2xl font-heading font-bold text-foreground">
                      {totalBs.toLocaleString("es-VE", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                  <Separator
                    orientation="vertical"
                    className="h-10 opacity-30"
                  />
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
                      Total USD
                    </p>
                    <p className="text-2xl font-heading font-bold text-accent">
                      $
                      {totalUsd.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Submit */}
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
              id="report-submit"
              type="submit"
              className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 min-w-[200px]"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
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
                  Generando Documento...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-4 h-4"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                    <path d="M14 2v6h6" />
                    <line x1="12" y1="18" x2="12" y2="12" />
                    <line x1="9" y1="15" x2="15" y2="15" />
                  </svg>
                  Generar Documento
                </span>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

export default function NewReportPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-muted-foreground">
          Cargando formulario de certificación...
        </div>
      }
    >
      <NewReportForm />
    </Suspense>
  );
}
