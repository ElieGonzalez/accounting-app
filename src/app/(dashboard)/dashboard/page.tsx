import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { getBcvRate } from "@/lib/services/bcv";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface ClientData {
  full_name: string;
  document_id: string;
}

export default async function DashboardPage() {
  const supabase = await createClient();

  // Compute start of current month
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  // Fetch stats and recent activity concurrently
  const [
    clientsResult,
    reportsResult,
    monthReportsResult,
    bcvData,
    recentReportsResult,
  ] = await Promise.all([
    supabase.from("clients").select("id", { count: "exact", head: true }),
    supabase.from("reports").select("id", { count: "exact", head: true }),
    supabase
      .from("reports")
      .select("id", { count: "exact", head: true })
      .gte("created_at", startOfMonth),
    getBcvRate(),
    supabase
      .from("reports")
      .select(
        "id, created_at, report_type, total_bs, total_usd, file_url, clients(full_name, document_id)"
      )
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const totalClients = clientsResult.count ?? 0;
  const totalReports = reportsResult.count ?? 0;
  const monthReports = monthReportsResult.count ?? 0;
  const recentReports = recentReportsResult.data ?? [];

  const bcvDisplayRate = bcvData.rate
    ? "Bs. " +
      bcvData.rate.toLocaleString("es-VE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : "—";

  const stats = [
    {
      title: "Total Clientes",
      value: totalClients,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
      gradient: "from-primary/90 to-primary/70",
      shadow: "shadow-primary/20",
    },
    {
      title: "Total Reportes",
      value: totalReports,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
          <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
          <path d="M14 2v4a2 2 0 0 0 2 2h4" />
        </svg>
      ),
      gradient: "from-accent/90 to-accent/70",
      shadow: "shadow-accent/20",
    },
    {
      title: "Reportes este Mes",
      value: monthReports,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      ),
      gradient: "from-destructive/80 to-destructive/60",
      shadow: "shadow-destructive/20",
    },
    {
      title: "Tasa BCV Hoy",
      value: bcvDisplayRate,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
          <line x1="12" y1="1" x2="12" y2="23" />
          <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      ),
      gradient: "from-amber-600/80 to-amber-600/60",
      shadow: "shadow-amber-500/20",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header with Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-heading text-primary">Libro Mayor</h1>
          <p className="text-muted-foreground mt-1 font-medium">
            Resumen general del estado contable
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/dashboard/reports/new">
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4 mr-2"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
                <path d="M14 2v4a2 2 0 0 0 2 2h4" />
                <line x1="12" y1="11" x2="12" y2="17" />
                <line x1="9" y1="14" x2="15" y2="14" />
              </svg>
              Emitir Certificación
            </Button>
          </Link>
          <Link href="/dashboard/clients/new">
            <Button variant="outline" className="border-border hover:bg-muted">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4 mr-2"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <line x1="19" y1="8" x2="19" y2="14" />
                <line x1="22" y1="11" x2="16" y2="11" />
              </svg>
              Registrar Cliente
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card
            key={stat.title}
            className="border-ledger bg-card/90 backdrop-blur-sm hover:bg-card transition-colors shadow-sm"
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
                {stat.title}
              </CardTitle>
              <div
                className={`w-9 h-9 rounded border border-white/10 bg-gradient-to-br ${stat.gradient} flex items-center justify-center shadow-lg ${stat.shadow} text-white`}
              >
                {stat.icon}
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-heading font-bold text-foreground">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Activity Table */}
      <Card className="border-ledger bg-card/90 backdrop-blur-sm shadow-sm">
        <CardHeader className="border-b border-border/40 pb-4 bg-muted/20">
          <CardTitle className="font-heading text-xl text-primary">Asientos Recientes</CardTitle>
          <CardDescription className="text-muted-foreground font-medium">
            Últimos reportes y documentos generados en el libro
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {recentReports.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-muted-foreground italic bg-ledger-texture bg-opacity-20">
              <p>No hay asientos recientes para mostrar</p>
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
                  {recentReports.map((report) => {
                    const rawClient = report.clients as unknown;
                    const client = (
                      Array.isArray(rawClient) ? rawClient[0] : rawClient
                    ) as ClientData | null;

                    const formattedDate = (() => {
                      try {
                        const d = new Date(report.created_at);
                        const day = String(d.getDate()).padStart(2, "0");
                        const month = String(d.getMonth() + 1).padStart(2, "0");
                        const year = d.getFullYear();
                        return `${day}/${month}/${year}`;
                      } catch {
                        return report.created_at;
                      }
                    })();

                    const reportTypeLabel =
                      report.report_type === "ingresos" || !report.report_type
                        ? "Certificación de Ingresos"
                        : report.report_type;

                    return (
                      <TableRow
                        key={report.id}
                        className="hover:bg-muted/40 transition-colors"
                      >
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium text-foreground">
                              {client?.full_name ?? "Cliente sin registrar"}
                            </span>
                            {client?.document_id && (
                              <span className="text-xs text-muted-foreground font-mono">
                                {client.document_id}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className="border-primary/30 text-primary bg-primary/5"
                          >
                            {reportTypeLabel}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium">
                          {report.total_bs !== null && report.total_bs !== undefined
                            ? "Bs. " +
                              report.total_bs.toLocaleString("es-VE", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })
                            : "—"}
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium text-accent">
                          {report.total_usd !== null && report.total_usd !== undefined
                            ? "$" +
                              report.total_usd.toLocaleString("en-US", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })
                            : "—"}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm font-medium">
                          {formattedDate}
                        </TableCell>
                        <TableCell className="text-right">
                          {report.file_url ? (
                            <a
                              href={report.file_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Descargar documento"
                            >
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-accent hover:text-accent/80 hover:bg-accent/10"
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
                                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                  <polyline points="7 10 12 15 17 10" />
                                  <line x1="12" y1="15" x2="12" y2="3" />
                                </svg>
                                <span className="sr-only">Descargar</span>
                              </Button>
                            </a>
                          ) : (
                            <span className="text-muted-foreground text-xs italic">—</span>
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
    </div>
  );
}

