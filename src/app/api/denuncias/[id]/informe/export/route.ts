// app/api/denuncias/[id]/informe/export/route.ts

import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { PDFDocument, PDFFont, rgb, PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { withAuth, JwtPayload } from "@/lib/auth";
import fs from "fs";
import path from "path";
import { decodeEntities } from "@/lib/htmlEntities";
import { registrarBitacora } from "@/lib/bitacora";

const getFullRoleName = (roleName: string) => {
  switch (roleName.toLowerCase()) {
    case "tecnico_control":
      return "TÉCNICO DE CONTROL Y FISCALIZACIÓN";
    case "encargado_fiscalizacion":
      return "ENCARGADO DE CONTROL Y FISCALIZACIÓN";
    default:
      return roleName.replace(/_/g, " ").toUpperCase();
  }
};

// Clase para manejar el estado del PDF y la lógica de paginación
class PDFReportGenerator {
  public pdfDoc: PDFDocument;
  public page: PDFPage;
  public width: number;
  public height: number;
  public y: number;
  public readonly margins = { top: 50, bottom: 70, left: 70, right: 70 };
  private readonly font: PDFFont;
  private readonly boldFont: PDFFont;
  private readonly logoImage: any;

  constructor(
    pdfDoc: PDFDocument,
    font: PDFFont,
    boldFont: PDFFont,
    logoImage: any,
  ) {
    this.pdfDoc = pdfDoc;
    this.font = font;
    this.boldFont = boldFont;
    this.logoImage = logoImage;
    this.page = pdfDoc.addPage();
    const { width, height } = this.page.getSize();
    this.width = width;
    this.height = height;
    this.y = height - this.margins.top;
    this.drawLogo();
  }

  private drawLogo() {
    const logoDims = this.logoImage.scale(0.015);
    this.page.drawImage(this.logoImage, {
      x: this.width - this.margins.right - logoDims.width,
      y: this.height - this.margins.top - logoDims.height + 20,
      width: logoDims.width,
      height: logoDims.height,
    });
    this.y = this.height - this.margins.top - 60;
  }
  public checkAndAddPage(requiredSpace: number) {
    if (this.y - requiredSpace < this.margins.bottom) {
      this.page = this.pdfDoc.addPage();
      this.drawLogo();
      return true;
    }
    return false;
  }

  // Método principal para dibujar texto con wrapping automático y paginación
  drawText(
    text: string,
    options: {
      x?: number;
      font?: PDFFont;
      size: number;
      lineHeight: number;
      maxWidth: number;
      bold?: boolean;
    },
  ) {
    const {
      x = this.margins.left,
      font = this.font,
      size,
      lineHeight,
      maxWidth,
    } = options;

    // Procesar párrafos
    const paragraphs = text.split("\n\n");

    for (const paragraph of paragraphs) {
      const lines = paragraph.split("\n");

      for (const line of lines) {
        // Paso 1: Pre-procesar palabras para romper las que sean "gigantes"
        const rawWords = line.split(" ");
        const processedWords: string[] = [];

        for (const word of rawWords) {
          const wordWidth = font.widthOfTextAtSize(word, size);
          // Si la palabra por sí sola es más ancha que el espacio disponible...
          if (wordWidth > maxWidth) {
            // ...la desmenuzamos en pedazos que quepan
            let currentChunk = "";
            for (const char of word) {
              const testChunk = currentChunk + char;
              if (font.widthOfTextAtSize(testChunk, size) > maxWidth) {
                processedWords.push(currentChunk);
                currentChunk = char;
              } else {
                currentChunk = testChunk;
              }
            }
            if (currentChunk) processedWords.push(currentChunk);
          } else {
            processedWords.push(word);
          }
        }

        // Paso 2: Lógica estándar de wrapping (ahora segura porque no hay palabras gigantes)
        let currentLine = "";

        for (const word of processedWords) {
          const testLine = currentLine + word + " ";
          const textWidth = font.widthOfTextAtSize(testLine, size);

          if (textWidth > maxWidth && currentLine.length > 0) {
            this.checkAndAddPage(lineHeight);
            this.page.drawText(currentLine.trim(), {
              x,
              y: this.y,
              font,
              size,
              color: rgb(0, 0, 0),
            });
            this.y -= lineHeight;
            currentLine = word + " ";
          } else {
            currentLine = testLine;
          }
        }

        // Dibujar el remanente de la línea
        if (currentLine.trim()) {
          this.checkAndAddPage(lineHeight);
          this.page.drawText(currentLine.trim(), {
            x,
            y: this.y,
            font,
            size,
            color: rgb(0, 0, 0),
          });
          this.y -= lineHeight;
        }
      }

      // Espacio entre párrafos
      this.y -= lineHeight * 0.5;
    }
  }

  // Método específico para campos con label (A:, DE:, REF.:, etc.)
  drawField(
    label: string,
    content: string,
    options?: { multiline?: boolean; maxWidth?: number },
  ) {
    const {
      multiline = false,
      maxWidth = this.width - this.margins.left - 100,
    } = options || {};

    const labelX = this.margins.left;
    const valueX = this.margins.left + 60;
    const fieldSpacing = 25;

    this.checkAndAddPage(multiline ? fieldSpacing * 2 : 20);

    this.page.drawText(label, {
      x: labelX,
      y: this.y,
      font: this.boldFont,
      size: 11,
    });

    if (multiline) {
      // Para contenido multilínea (como A: y DE:)
      const lines = content.split("\n");
      let currentY = this.y;

      for (const line of lines) {
        this.checkAndAddPage(14);
        this.page.drawText(line, {
          x: valueX,
          y: currentY,
          font: this.font,
          size: 11,
          color: rgb(0, 0, 0),
        });
        currentY -= 14;
      }
      this.y -= fieldSpacing * 2;
    } else {
      // Para contenido en línea única o con wrapping (como REF.:)
      this.drawText(content, {
        x: valueX,
        size: 11,
        lineHeight: 14,
        maxWidth: this.width - valueX - this.margins.right,
      });
      this.y -= fieldSpacing;
    }
  }

  drawLine() {
    const lineY = this.y - 10;
    this.checkAndAddPage(0);
    this.page.drawLine({
      start: { x: this.margins.left, y: lineY },
      end: { x: this.width - this.margins.right, y: lineY },
      thickness: 0.5,
      color: rgb(0, 0, 0),
    });
    this.y = lineY - 30;
  }

  getPdfBytes() {
    return this.pdfDoc.save();
  }
}

/**
 * GET /api/denuncias/[id]/informe/export
 * Genera y descarga el PDF del informe final
 * Requiere: autenticación
 */
async function handleGET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload,
) {
  try {
    const { id: denunciaId } = await params;
    const informe = await prisma.informeFinal.findUnique({
      where: { denuncia_id: denunciaId },
      include: {
        denuncia: true,
        creado_por: { include: { rol: true } },
      },
    });

    if (!informe) {
      return NextResponse.json(
        { error: "Informe no encontrado." },
        { status: 404 },
      );
    }

    const logoBytes = fs.readFileSync(
      path.join(
        process.cwd(),
        "public/images/LOGO-CONSEJO-DE-LA-MAGISTRATURA.png",
      ),
    );
    const fontBytes = fs.readFileSync(
      path.join(process.cwd(), "public/fonts/DejaVuSans.ttf"),
    );
    const boldFontBytes = fs.readFileSync(
      path.join(process.cwd(), "public/fonts/DejaVuSans-Bold.ttf"),
    );

    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);

    const logoImage = await pdfDoc.embedPng(logoBytes);
    const font = await pdfDoc.embedFont(fontBytes);
    const boldFont = await pdfDoc.embedFont(boldFontBytes);

    const generator = new PDFReportGenerator(pdfDoc, font, boldFont, logoImage);

    // Título y subtítulo
    const title = `INFORME N°${
      informe.denuncia.codigo_denuncia.split("-")[2]
    }/${new Date().getFullYear()}`;
    const subtitle = "UNIDAD DE CONTROL Y FISCALIZACIÓN";

    const titleWidth = boldFont.widthOfTextAtSize(title, 12);
    const subtitleWidth = font.widthOfTextAtSize(subtitle, 11);

    generator.page.drawText(title, {
      x: (generator.width - titleWidth) / 2,
      y: generator.y,
      font: boldFont,
      size: 12,
    });
    generator.y -= 15;

    generator.page.drawText(subtitle, {
      x: (generator.width - subtitleWidth) / 2,
      y: generator.y,
      font,
      size: 11,
    });
    generator.y -= 40;

    // Campos del encabezado
    generator.drawField(
      "A:",
      `${
        decodeEntities(informe.destinatario_nombre)
      }\n${decodeEntities(informe.destinatario_cargo).toUpperCase()}`,
      { multiline: true },
    );

    const rolFormateado = getFullRoleName(informe.creado_por.rol.nombre)
      .replace(/_/g, " ")
      .toUpperCase();
    generator.drawField(
      "DE:",
      `${informe.creado_por.nombre}\n${rolFormateado}`,
      { multiline: true },
    );

    generator.drawField("REF.:", decodeEntities(informe.referencia));

    const fechaFormateada = `Trinidad, ${new Date(
      informe.fecha_creacion,
    ).toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    })}`;
    generator.drawField("FECHA:", fechaFormateada);

    generator.drawLine();

    // Secciones de contenido
    const sections = [
      { title: "I.- ANTECEDENTES.-", content: decodeEntities(informe.antecedentes) },
      { title: "II. MARCO NORMATIVO.-", content: decodeEntities(informe.marco_normativo) },
      {
        title: "III. ANÁLISIS Y DESARROLLO DEL CASO.-",
        content: decodeEntities(informe.analisis_desarrollo),
      },
      { title: "IV. CONCLUSIONES.-", content: decodeEntities(informe.conclusiones) },
      { title: "V. RECOMENDACIÓN.-", content: decodeEntities(informe.recomendaciones) },
    ];

    const contentMaxWidth =
      generator.width - generator.margins.left - generator.margins.right;

    for (const section of sections) {
      generator.checkAndAddPage(40);

      generator.page.drawText(section.title, {
        x: generator.margins.left,
        y: generator.y,
        font: boldFont,
        size: 12,
      });
      generator.y -= 25;

      generator.drawText(section.content || "", {
        size: 11,
        lineHeight: 15,
        maxWidth: contentMaxWidth,
      });

      generator.y -= 15;
    }

    const pdfBytes = await generator.getPdfBytes();
    const filename = `Informe-Final-${informe.denuncia.codigo_denuncia}.pdf`;

    // Trazabilidad: queda registrado quién exportó el informe
    await registrarBitacora(prisma, {
      denunciaId,
      usuarioId: user.userId,
      accion: "INFORME_FINAL_EXPORTADO",
      descripcion: "Informe final exportado a PDF.",
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      console.error("Error al generar el PDF:", error.message);
    }
    return NextResponse.json(
      { error: "Error interno al generar el PDF." },
      { status: 500 },
    );
  }
}

// SEGURIDAD: Middleware centralizado
export const GET = withAuth(handleGET);
