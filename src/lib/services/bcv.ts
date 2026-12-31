export interface BcvRate {
  rate: number | null;
  date: string | null;
  source: string;
  error?: string;
}

export async function getBcvRate(): Promise<BcvRate> {
  try {
    const response = await fetch(
      "https://ve.dolarapi.com/v1/dolares/oficial",
      {
        next: { revalidate: 3600 }, // Cache for 1 hour
        signal: AbortSignal.timeout(5000), // 5 second timeout
      }
    );

    if (!response.ok) {
      throw new Error(`BCV API responded with status: ${response.status}`);
    }

    const data = await response.json();

    const rate: BcvRate = {
      rate: typeof data?.promedio === "number" ? data.promedio : null,
      date: typeof data?.fechaActualizacion === "string" ? data.fechaActualizacion : null,
      source: "BCV (via dolarapi.com)",
    };

    if (rate.rate === null) {
      throw new Error("Could not parse BCV rate from response");
    }

    return rate;
  } catch (error) {
    console.error("Error fetching BCV rate:", error);
    return {
      rate: null,
      date: null,
      source: "manual",
      error:
        error instanceof Error
          ? error.message
          : "No se pudo obtener la tasa BCV automáticamente",
    };
  }
}
