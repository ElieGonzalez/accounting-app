import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  ReportsDirectory,
  type ReportWithDetails,
} from "@/components/reports/reports-directory";

export default async function ReportsPage() {
  const supabase = await createClient();

  const { data: reports } = await supabase
    .from("reports")
    .select(`
      *,
      clients (*),
      income_items (*)
    `)
    .order("created_at", { ascending: false });

  const initialReports = (reports as unknown as ReportWithDetails[]) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-heading text-primary">
            Reportes Contables
          </h1>
          <p className="text-muted-foreground mt-1 font-medium">
            Registro de documentos y certificaciones generadas
          </p>
        </div>
        <Link href="/dashboard/reports/new">
          <Button className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300">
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
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Nuevo Asiento
          </Button>
        </Link>
      </div>

      <ReportsDirectory initialReports={initialReports} />
    </div>
  );
}
