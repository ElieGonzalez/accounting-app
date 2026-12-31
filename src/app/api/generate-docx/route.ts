import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import Docxtemplater from "docxtemplater";
import PizZip from "pizzip";
import * as fs from "fs";
import * as path from "path";

export const generateDocxSchema = z
  .object({
    client_id: z.string().uuid("ID de cliente inválido").optional().or(z.literal("")),
    is_new_client: z.boolean().default(false),
    new_client_name: z.string().optional().or(z.literal("")),
    new_client_document: z.string().max(10, "Máximo 10 caracteres").optional().or(z.literal("")),
    period_start: z.string().min(1, "Fecha de inicio es requerida"),
    period_end: z.string().min(1, "Fecha de fin es requerida"),
    target_entity: z.string().optional().nullable().or(z.literal("")),
    issue_city: z.string().optional().nullable().or(z.literal("")),
    issue_date: z.string().min(1, "Fecha de emisión es requerida"),
    bcv_rate: z.number().positive("La tasa BCV debe ser mayor a 0"),
    income_items: z
      .array(
        z.object({
          description: z.string().min(1, "Descripción requerida"),
          amount_bs: z.number().nonnegative("El monto en Bs debe ser mayor o igual a 0"),
          amount_usd: z.number().nonnegative("El monto en USD debe ser mayor o igual a 0"),
        })
      )
      .min(1, "Al menos un concepto es requerido")
      .max(5, "Máximo 5 conceptos de ingresos permitidos"),
    total_bs: z.number().optional(),
    total_usd: z.number().optional(),
    created_by: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.is_new_client) {
      if (!data.new_client_name || data.new_client_name.trim().length === 0) {
        ctx.addIssue({
          path: ["new_client_name"],
          code: "custom",
          message: "El nombre del nuevo cliente es requerido",
        });
      }
      if (!data.new_client_document || data.new_client_document.trim().length === 0) {
        ctx.addIssue({
          path: ["new_client_document"],
          code: "custom",
          message: "La cédula o RIF del nuevo cliente es requerida",
        });
      }
    } else {
      if (!data.client_id || data.client_id.trim().length === 0) {
        ctx.addIssue({
          path: ["client_id"],
          code: "custom",
          message: "Debes seleccionar un cliente existente de la lista",
        });
      }
    }
  });

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("es-VE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatCurrency(amount: number, currency: "bs" | "usd"): string {
  if (currency === "bs") {
    return amount.toLocaleString("es-VE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const rawBody = await request.json();

    // Strict server-side Zod validation
    const parseResult = generateDocxSchema.safeParse(rawBody);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          error: "Datos de reporte inválidos",
          details: parseResult.error.flatten(),
        },
        { status: 400 }
      );
    }

    const body = parseResult.data;

    // Validate user session
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ message: "No autorizado" }, { status: 401 });
    }

    let client;
    let finalClientId = body.client_id;

    if (body.is_new_client) {
      // Create a new client on the fly
      if (!body.new_client_name || !body.new_client_document) {
        return NextResponse.json(
          { message: "Faltan datos para crear el cliente" },
          { status: 400 }
        );
      }

      const { data: newClientData, error: createError } = await supabase
        .from("clients")
        .insert({
          full_name: body.new_client_name,
          document_id: body.new_client_document,
          nationality: "Venezolano(a)", // default
          created_by: user.id,
        })
        .select()
        .single();

      if (createError || !newClientData) {
        return NextResponse.json(
          {
            message:
              "Error al registrar el nuevo cliente: " + createError?.message,
          },
          { status: 500 }
        );
      }

      client = newClientData;
      finalClientId = newClientData.id;
    } else {
      // Fetch existing client data
      if (!finalClientId) {
        return NextResponse.json(
          { message: "No se proporcionó el ID del cliente" },
          { status: 400 }
        );
      }

      const { data: existingClient, error: clientError } = await supabase
        .from("clients")
        .select("*")
        .eq("id", finalClientId)
        .single();

      if (clientError || !existingClient) {
        return NextResponse.json(
          { message: "Cliente no encontrado" },
          { status: 404 }
        );
      }
      client = existingClient;
    }

    // Fetch accountant settings
    const { data: settings } = await supabase
      .from("accountant_settings")
      .select("*")
      .limit(1)
      .single();

    // Server-side calculation of totals
    const totalBs = body.income_items.reduce(
      (sum, item) => sum + item.amount_bs,
      0
    );
    const totalUsd =
      body.bcv_rate > 0
        ? Math.round((totalBs / body.bcv_rate) * 100) / 100
        : 0;

    // Build 5 fixed items for the Spanish template (certificacion-ingresos.docx)
    const fixedItems: Record<string, string> = {};
    for (let i = 1; i <= 5; i++) {
      const item = body.income_items?.[i - 1];
      if (item) {
        fixedItems[`CONCEPTO_${i}`] = item.description || "";
        fixedItems[`BS_${i}`] = formatCurrency(item.amount_bs, "bs");
        fixedItems[`USD_${i}`] = formatCurrency(item.amount_usd, "usd");
      } else {
        fixedItems[`CONCEPTO_${i}`] = "";
        fixedItems[`BS_${i}`] = "";
        fixedItems[`USD_${i}`] = "";
      }
    }

    // Activity description from client info
    const actividadCliente =
      client.profession?.trim() ||
      client.role?.trim() ||
      "Libre Ejercicio y Actividad Económica Independiente";

    // Prepare template data
    const templateData = {
      // Keys expected by certificacion-ingresos.docx
      TRATAMIENTO: "",
      NOMBRE_COMPLETO: client.full_name || "",
      CEDULA: client.document_id || "",
      ACTIVIDAD: actividadCliente,
      FECHA_DESDE: formatDate(body.period_start),
      FECHA_HASTA: formatDate(body.period_end),
      DESTINATARIO_PROPOSITO:
        body.target_entity?.trim() || "A QUIEN PUEDA INTERESAR",
      CIUDAD: body.issue_city?.trim() || settings?.address || "Caracas",
      FECHA_EMISION_TEXTO: formatDate(body.issue_date),
      TOTAL_BS: formatCurrency(totalBs, "bs"),
      TOTAL_USD: formatCurrency(totalUsd, "usd"),
      TASA_BCV: formatCurrency(body.bcv_rate, "bs"),
      FECHA_TASA: formatDate(body.issue_date),
      ...fixedItems,

      // Generic keys (for fallback generator or alternative templates)
      client_name: client.full_name,
      client_document: client.document_id,
      client_nationality: client.nationality || "Venezolano(a)",
      client_profession: client.profession || "",
      client_role: client.role || "",
      client_company: client.company || "",
      client_address: client.address || "",
      client_phone: client.phone || "",

      // Report info
      period_start: formatDate(body.period_start),
      period_end: formatDate(body.period_end),
      target_entity: body.target_entity || "",
      issue_city: body.issue_city || "",
      issue_date: formatDate(body.issue_date),
      bcv_rate: body.bcv_rate.toString(),

      // Income items
      income_items: body.income_items.map((item, index) => ({
        index: index + 1,
        description: item.description,
        amount_bs: formatCurrency(item.amount_bs, "bs"),
        amount_usd: formatCurrency(item.amount_usd, "usd"),
      })),

      // Totals
      total_bs: formatCurrency(totalBs, "bs"),
      total_usd: formatCurrency(totalUsd, "usd"),

      // Accountant info
      accountant_name: settings?.name || "",
      accountant_cpc: settings?.cpc || "",
      accountant_address: settings?.address || "",
      accountant_phone: settings?.phone || "",
      accountant_email: settings?.email || "",
    };

    // Load template
    const templatePath = path.join(
      process.cwd(),
      "src",
      "lib",
      "templates",
      "certificacion-ingresos.docx"
    );

    let docBuffer: Buffer;

    if (fs.existsSync(templatePath)) {
      // Use custom template if available
      const templateContent = fs.readFileSync(templatePath);
      const zip = new PizZip(templateContent);
      const doc = new Docxtemplater(zip, {
        paragraphLoop: true,
        linebreaks: true,
        delimiters: { start: "{{", end: "}}" },
        nullGetter: () => "",
      });
      doc.render(templateData);
      const buf = doc.getZip().generate({
        type: "nodebuffer",
        compression: "DEFLATE",
      });
      docBuffer = Buffer.from(buf);
    } else {
      // Generate a simple docx without template
      const zip = new PizZip();

      // Content Types
      zip.file(
        "[Content_Types].xml",
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
          '<Default Extension="xml" ContentType="application/xml"/>' +
          '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
          "</Types>"
      );

      // Relationships
      zip.file(
        "_rels/.rels",
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
          "</Relationships>"
      );

      zip.file(
        "word/_rels/document.xml.rels",
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          "</Relationships>"
      );

      // Build income items paragraphs
      const itemsXml = templateData.income_items
        .map(
          (item) =>
            `<w:p><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${item.index}. ${item.description} — Bs. ${item.amount_bs} (USD ${item.amount_usd})</w:t></w:r></w:p>`
        )
        .join("");

      // Document content
      const documentXml =
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<w:document xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:w10="urn:schemas-microsoft-com:office:word" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup" xmlns:wpi="http://schemas.microsoft.com/office/word/2010/wordprocessingInk" xmlns:wne="http://schemas.microsoft.com/office/word/2006/wordml" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" mc:Ignorable="w14 wp14">' +
        "<w:body>" +
        // Title
        '<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="28"/></w:rPr><w:t>CERTIFICACIÓN DE INGRESOS</w:t></w:r></w:p>' +
        "<w:p/>" +
        // Date and city
        `<w:p><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${templateData.issue_city}, ${templateData.issue_date}</w:t></w:r></w:p>` +
        "<w:p/>" +
        // Target entity
        (templateData.target_entity
          ? `<w:p><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">Dirigido a: ${templateData.target_entity}</w:t></w:r></w:p><w:p/>`
          : "") +
        // Body text
        `<w:p><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">Quien suscribe, ${templateData.accountant_name}, titular del CPC ${templateData.accountant_cpc}, por medio de la presente CERTIFICO que el(la) ciudadano(a) ${templateData.client_name}, titular de la cédula de identidad ${templateData.client_document}, de nacionalidad ${templateData.client_nationality}, durante el período comprendido desde ${templateData.period_start} hasta ${templateData.period_end}, percibió los siguientes ingresos:</w:t></w:r></w:p>` +
        "<w:p/>" +
        // Income items
        itemsXml +
        "<w:p/>" +
        // Totals
        `<w:p><w:r><w:rPr><w:b/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">TOTAL INGRESOS: Bs. ${templateData.total_bs} (USD ${templateData.total_usd})</w:t></w:r></w:p>` +
        `<w:p><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">Tasa BCV aplicada: Bs. ${templateData.bcv_rate} por USD</w:t></w:r></w:p>` +
        "<w:p/>" +
        // Closing
        '<w:p><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t>Constancia que se expide a solicitud de la parte interesada.</w:t></w:r></w:p>' +
        "<w:p/><w:p/><w:p/>" +
        // Signature
        '<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t>____________________________</w:t></w:r></w:p>' +
        `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="22"/></w:rPr><w:t>${templateData.accountant_name}</w:t></w:r></w:p>` +
        `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">CPC: ${templateData.accountant_cpc}</w:t></w:r></w:p>` +
        "</w:body></w:document>";

      zip.file("word/document.xml", documentXml);

      const buf = zip.generate({
        type: "nodebuffer",
        compression: "DEFLATE",
      });
      docBuffer = Buffer.from(buf);
    }

    // Generate unique filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const sanitizedClientName = client.full_name
      .replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ ]/g, "")
      .replace(/\s+/g, "_");
    const fileName = `certificacion_${sanitizedClientName}_${timestamp}.docx`;

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("documents")
      .upload(fileName, docBuffer, {
        contentType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        cacheControl: "3600",
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return NextResponse.json(
        { message: "Error al subir el documento: " + uploadError.message },
        { status: 500 }
      );
    }

    // Get public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from("documents").getPublicUrl(fileName);

    // Save report to database
    const { data: report, error: reportError } = await supabase
      .from("reports")
      .insert({
        created_by: user.id,
        client_id: finalClientId,
        report_type: "certificacion_ingresos",
        period_start: body.period_start,
        period_end: body.period_end,
        target_entity: body.target_entity || null,
        issue_city: body.issue_city || null,
        issue_date: body.issue_date,
        bcv_rate: body.bcv_rate,
        total_bs: totalBs,
        total_usd: totalUsd,
        file_url: publicUrl,
      })
      .select()
      .single();

    if (reportError) {
      console.error("Report insert error:", reportError);
      return NextResponse.json(
        { message: "Error al guardar el reporte: " + reportError.message },
        { status: 500 }
      );
    }

    // Save income items
    const incomeItemsToInsert = body.income_items.map((item) => ({
      report_id: report.id,
      description: item.description,
      amount_bs: item.amount_bs,
      amount_usd: item.amount_usd,
    }));

    const { error: itemsError } = await supabase
      .from("income_items")
      .insert(incomeItemsToInsert);

    if (itemsError) {
      console.error("Income items insert error:", itemsError);
    }

    return NextResponse.json({
      success: true,
      report_id: report.id,
      file_url: publicUrl,
      file_name: fileName,
    });
  } catch (error) {
    console.error("Generate DOCX error:", error);
    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : "Error interno del servidor",
      },
      { status: 500 }
    );
  }
}
