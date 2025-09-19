// app/api/denuncias/[id]/informe/export/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";
import { PDFDocument, PDFFont, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();

interface JwtPayload {
  userId: string;
  nombre: string;
  rol: string;
}

const verifyToken = (token: string) => {
  try {
    return jwt.verify(
      token,
      process.env.JWT_SECRET || "default-secret-key"
    ) as JwtPayload;
  } catch {
    return null;
  }
};

interface DrawTextOptions {
  font: PDFFont;
  size: number;
  lineHeight: number;
  maxWidth: number;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = request.headers.get("Authorization")?.split(" ")[1];
  if (!token || !verifyToken(token)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const { id: denunciaId } = await params; 
    const informe = await prisma.informeFinal.findUnique({
      where: { denuncia_id: denunciaId },
      include: { denuncia: true, creado_por: true },
    });

    if (!informe) {
      return NextResponse.json(
        { error: "Informe no encontrado." },
        { status: 404 }
      );
    }

    const fontBytes = fs.readFileSync(
      path.join(process.cwd(), "public/fonts/DejaVuSans.ttf")
    );
    const boldFontBytes = fs.readFileSync(
      path.join(process.cwd(), "public/fonts/DejaVuSans-Bold.ttf")
    );
    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);
    const font = await pdfDoc.embedFont(fontBytes);
    const boldFont = await pdfDoc.embedFont(boldFontBytes);

    let page = pdfDoc.addPage();
    const { width, height } = page.getSize();
    const margins = { top: 70, bottom: 70, left: 60, right: 60 };
    let y = height - margins.top;

    const drawText = (text: string, options: DrawTextOptions) => {
      const { font, size, lineHeight, maxWidth } = options;
      const paragraphs = text.split("\n\n");

      for (const para of paragraphs) {
        const lines = para.split("\n");
        for (const line of lines) {
          const words = line.split(" ");
          let currentLine = "";

          for (const word of words) {
            const testLine = currentLine + word + " ";
            const textWidth = font.widthOfTextAtSize(testLine, size);

            if (textWidth > maxWidth && currentLine.length > 0) {
              if (y < margins.bottom) {
                page = pdfDoc.addPage();
                y = height - margins.top;
              }
              page.drawText(currentLine, {
                x: margins.left,
                y,
                font,
                size,
                color: rgb(0, 0, 0),
              });
              y -= lineHeight;
              currentLine = word + " ";
            } else {
              currentLine = testLine;
            }
          }

          if (currentLine) {
            if (y < margins.bottom) {
              page = pdfDoc.addPage();
              y = height - margins.top;
            }
            page.drawText(currentLine, {
              x: margins.left,
              y,
              font,
              size,
              color: rgb(0, 0, 0),
            });
            y -= lineHeight;
          }
        }
        y -= lineHeight * 0.5;
      }
    };

    const drawHeaderField = (label: string, value: string) => {
      page.drawText(label, { x: margins.left, y, font: boldFont, size: 11 });
      y -= 14;

      const maxWidth = width - margins.left - 100;
      const paragraphs = value.split("\n");

      for (const para of paragraphs) {
        const words = para.split(" ");
        let line = "";

        for (const word of words) {
          const testLine = line + word + " ";
          const textWidth = font.widthOfTextAtSize(testLine, 11);

          if (textWidth > maxWidth && line.length > 0) {
            page.drawText(line, { x: margins.left + 50, y, font, size: 11 });
            y -= 14;
            line = word + " ";
          } else {
            line = testLine;
          }
        }

        if (line) {
          page.drawText(line, { x: margins.left + 50, y, font, size: 11 });
          y -= 14;
        }
        y -= 6;
      }

      y -= 6;
    };

    page.drawText(`INFORME N° XX/2025`, {
      x: margins.left,
      y,
      font: boldFont,
      size: 14,
    });
    page.drawText(`CAUSA N° ${informe.denuncia.codigo_denuncia}`, {
      x: width - margins.right - 150,
      y,
      font: boldFont,
      size: 12,
    });
    y -= 40;

    drawHeaderField(
      "A:",
      `${informe.destinatario_nombre}\n${informe.destinatario_cargo}`
    );
    drawHeaderField(
      "DE:",
      `${informe.creado_por.nombre}\nTÉCNICO DE CONTROL Y FISCALIZACIÓN`
    );
    drawHeaderField("REF:", informe.referencia);
    drawHeaderField(
      "FECHA:",
      new Date(informe.fecha_creacion).toLocaleDateString("es-BO", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    );
    y -= 40;

    const sections = [
      { title: "1.- ANTECEDENTES.-", content: informe.antecedentes },
      { title: "II. MARCO NORMATIVO.-", content: informe.marco_normativo },
      {
        title: "III. ANÁLISIS Y DESARROLLO DEL CASO.-",
        content: informe.analisis_desarrollo,
      },
      { title: "IV. CONCLUSIONES.-", content: informe.conclusiones },
      { title: "V. RECOMENDACIÓN.-", content: informe.recomendaciones },
    ];

    const contentMaxWidth = width - margins.left - margins.right;

    for (const section of sections) {
      if (y < margins.bottom + 40) {
        page = pdfDoc.addPage();
        y = height - margins.top;
      }

      page.drawText(section.title, {
        x: margins.left,
        y,
        font: boldFont,
        size: 12,
      });
      y -= 25;

      drawText(section.content || "", {
        font,
        size: 11,
        lineHeight: 15,
        maxWidth: contentMaxWidth,
      });
      y -= 15;
    }

    const pdfBytes = await pdfDoc.save();
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Informe-${informe.denuncia.codigo_denuncia}.pdf"`,
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      console.error("Error al generar el PDF:", error.message);
    }
    return NextResponse.json(
      { error: "Error interno al generar el PDF." },
      { status: 500 }
    );
  }
}
