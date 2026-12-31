"use client";

import { useState, useMemo, useEffect } from "react";
import { Search, Eye, Download, X, FileText } from "lucide-react";
import type { Tables } from "@/lib/database.types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { Separator } from "@/components/ui/separator";

export type ReportWithDetails = Tables<"reports"> & {
  clients: Tables<"clients"> | null;
  income_items: Tables<"income_items">[];
};

interface ReportsDirectoryProps {
  initialReports: ReportWithDetails[];
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  try {
    const d = dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`;
    return new Date(d).toLocaleDateString("es-VE");
  } catch {
    return dateStr;
  }
}

export function ReportsDirectory({ initialReports }: ReportsDirectoryProps) {
  const [reports, setReports] = useState<ReportWithDetails[]>(initialReports);
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedReport, setSelectedReport] = useState<ReportWithDetails | null>(
    null
  );

  useEffect(() => {
    setReports(initialReports);
  }, [initialReports]);

  const hasActiveFilters = Boolean(searchQuery.trim() || startDate || endDate);

  const handleClearFilters = () => {
    setSearchQuery("");
    setStartDate("");
    setEndDate("");
  };

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      // 1. Text filter on client name or document id
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const clientName = report.clients?.full_name?.toLowerCase() || "";
        const documentId = report.clients?.document_id?.toLowerCase() || "";
        if (!clientName.includes(q) && !documentId.includes(q)) {
          return false;
        }
      }

      // 2. Date filter (uses issue_date or created_at date part)
      const reportDate =
        report.issue_date ||
        (report.created_at ? report.created_at.split("T")[0] : "");

      if (startDate && reportDate < startDate) {
        return false;
      }
      if (endDate && reportDate > endDate) {
        return false;
      }

      return true;
    });
  }, [reports, searchQuery, startDate, endDate]);

  return (
    <>
      <Card className="border-ledger bg-card/90 backdrop-blur-sm shadow-sm">
        <CardHeader className="border-b border-border/40 pb-4 bg-muted/20">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <CardTitle className="font-heading text-xl text-primary">
                  Documentos Generados
                </CardTitle>
                <CardDescription className="text-muted-foreground font-medium">
                  {filteredReports.length} de {reports.length} reporte(s) en
                  total en el libro
                </CardDescription>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end pt-1">
              {/* Search by Client */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por cliente o cédula..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 bg-background/60 text-sm"
                />
              </div>

              {/* Start Date */}
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Desde
                </span>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-background/60 text-sm"
                />
              </div>

              {/* End Date */}
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Hasta
                </span>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-background/60 text-sm"
                />
              </div>

              {/* Clear filters button */}
              <div>
                {hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClearFilters}
                    className="w-full gap-1.5 border-dashed border-primary/30 text-muted-foreground hover:text-foreground text-sm"
                  >
                    <X className="w-3.5 h-3.5" />
                    Limpiar Filtros
                  </Button>
                ) : (
                  <div className="h-9 hidden lg:block" />
                )}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filteredReports.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-44 text-muted-foreground gap-2 italic bg-ledger-texture bg-opacity-20">
              <FileText className="w-10 h-10 opacity-40" />
              <p>
                {reports.length === 0
                  ? "No hay asientos contables registrados aún"
                  : "No se encontraron reportes con los filtros aplicados"}
              </p>
              {hasActiveFilters && (
                <Button
                  variant="link"
                  size="sm"
                  onClick={handleClearFilters}
                  className="text-primary text-xs"
                >
                  Restablecer filtros de búsqueda
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow className="border-border/60 hover:bg-transparent">
                    <TableHead className="font-heading font-bold text-muted-foreground uppercase text-xs tracking-wider">
                      Cliente
                    </TableHead>
                    <TableHead className="font-heading font-bold text-muted-foreground uppercase text-xs tracking-wider">
                      Tipo
                    </TableHead>
                    <TableHead className="font-heading font-bold text-muted-foreground uppercase text-xs tracking-wider">
                      Período
                    </TableHead>
                    <TableHead className="text-right font-heading font-bold text-muted-foreground uppercase text-xs tracking-wider">
                      Total Bs.
                    </TableHead>
                    <TableHead className="text-right font-heading font-bold text-muted-foreground uppercase text-xs tracking-wider">
                      Total USD
                    </TableHead>
                    <TableHead className="font-heading font-bold text-muted-foreground uppercase text-xs tracking-wider">
                      Fecha
                    </TableHead>
                    <TableHead className="text-right font-heading font-bold text-muted-foreground uppercase text-xs tracking-wider">
                      Acciones
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReports.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">
                        <div>
                          <span>{report.clients?.full_name ?? "—"}</span>
                          {report.clients?.document_id && (
                            <span className="block text-xs font-mono text-muted-foreground">
                              {report.clients.document_id}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="border-primary/30 text-primary bg-primary/5"
                        >
                          Cert. Ingresos
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDate(report.period_start)} —{" "}
                        {formatDate(report.period_end)}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {report.total_bs?.toLocaleString("es-VE", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        }) ?? "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium text-accent">
                        $
                        {report.total_usd?.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        }) ?? "—"}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDate(report.issue_date || report.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedReport(report)}
                            className="gap-1 text-muted-foreground hover:text-foreground"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Ver Detalle
                          </Button>
                          {report.file_url && (
                            <a
                              href={report.file_url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Button
                                size="sm"
                                variant="ghost"
                                className="gap-1 text-accent hover:text-accent/80 hover:bg-accent/10"
                              >
                                <Download className="w-3.5 h-3.5" />
                                Descargar
                              </Button>
                            </a>
                          )}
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

      {/* Detail Inspection Modal */}
      <Dialog
        open={!!selectedReport}
        onOpenChange={(open) => {
          if (!open) setSelectedReport(null);
        }}
      >
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detalle de Certificación de Ingresos</DialogTitle>
            <DialogDescription>
              Inspección de conceptos, importes certificados y datos del cliente
            </DialogDescription>
          </DialogHeader>

          {selectedReport && (
            <div className="space-y-5 py-2">
              {/* Client Info Grid */}
              <div className="p-4 rounded-lg bg-muted/30 border border-border/40 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Información del Cliente
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground text-xs block">
                      Nombre Completo:
                    </span>
                    <span className="font-medium text-foreground">
                      {selectedReport.clients?.full_name ?? "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs block">
                      Cédula / RIF:
                    </span>
                    <span className="font-mono text-foreground">
                      {selectedReport.clients?.document_id ?? "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs block">
                      Empresa:
                    </span>
                    <span>{selectedReport.clients?.company ?? "—"}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs block">
                      Profesión / Cargo:
                    </span>
                    <span>
                      {selectedReport.clients?.profession ||
                        selectedReport.clients?.role ||
                        "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs block">
                      Teléfono:
                    </span>
                    <span>{selectedReport.clients?.phone ?? "—"}</span>
                  </div>
                </div>
              </div>

              {/* Report Metadata Grid */}
              <div className="p-4 rounded-lg bg-muted/30 border border-border/40 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Parámetros del Documento
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground text-xs block">
                      Período Certificado:
                    </span>
                    <span className="font-medium">
                      {formatDate(selectedReport.period_start)} al{" "}
                      {formatDate(selectedReport.period_end)}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs block">
                      Fecha de Emisión:
                    </span>
                    <span>{formatDate(selectedReport.issue_date)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs block">
                      Entidad Destino:
                    </span>
                    <span>
                      {selectedReport.target_entity?.trim() ||
                        "A QUIEN PUEDA INTERESAR"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs block">
                      Ciudad de Emisión:
                    </span>
                    <span>{selectedReport.issue_city || "Caracas"}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs block">
                      Tasa BCV Aplicada:
                    </span>
                    <span className="font-mono font-medium text-primary">
                      Bs.{" "}
                      {selectedReport.bcv_rate?.toLocaleString("es-VE", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 4,
                      }) ?? "—"}{" "}
                      / USD
                    </span>
                  </div>
                </div>
              </div>

              {/* Itemized Income Items Breakdown */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Desglose de Conceptos de Ingreso ({selectedReport.income_items?.length ?? 0})
                </h4>
                <div className="border border-border/40 rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="w-10 text-center font-bold text-xs uppercase">
                          #
                        </TableHead>
                        <TableHead className="font-bold text-xs uppercase">
                          Descripción del Concepto
                        </TableHead>
                        <TableHead className="text-right font-bold text-xs uppercase">
                          Monto en Bs.
                        </TableHead>
                        <TableHead className="text-right font-bold text-xs uppercase">
                          Monto en USD
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {!selectedReport.income_items ||
                      selectedReport.income_items.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={4}
                            className="text-center text-muted-foreground italic py-4"
                          >
                            No se registraron conceptos desglosados en este reporte
                          </TableCell>
                        </TableRow>
                      ) : (
                        selectedReport.income_items.map((item, idx) => (
                          <TableRow key={item.id || idx}>
                            <TableCell className="text-center font-mono text-muted-foreground text-xs">
                              {idx + 1}
                            </TableCell>
                            <TableCell className="font-medium text-sm">
                              {item.description}
                            </TableCell>
                            <TableCell className="text-right font-mono text-sm">
                              Bs.{" "}
                              {item.amount_bs.toLocaleString("es-VE", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </TableCell>
                            <TableCell className="text-right font-mono text-sm text-accent">
                              $
                              {item.amount_usd.toLocaleString("en-US", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <Separator className="opacity-50" />

              {/* Totals Summary */}
              <div className="flex flex-col sm:flex-row justify-end gap-4">
                <div className="flex items-center gap-6 p-4 rounded-lg bg-card border border-border shadow-xs">
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
                      Total Bs.
                    </p>
                    <p className="text-xl font-heading font-bold text-foreground">
                      Bs.{" "}
                      {selectedReport.total_bs?.toLocaleString("es-VE", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }) ?? "0,00"}
                    </p>
                  </div>
                  <Separator
                    orientation="vertical"
                    className="h-10 opacity-40"
                  />
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
                      Total USD
                    </p>
                    <p className="text-xl font-heading font-bold text-accent">
                      $
                      {selectedReport.total_usd?.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }) ?? "0.00"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setSelectedReport(null)}
            >
              Cerrar
            </Button>
            {selectedReport?.file_url && (
              <a
                href={selectedReport.file_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground">
                  <Download className="w-4 h-4" />
                  Descargar Documento
                </Button>
              </a>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
