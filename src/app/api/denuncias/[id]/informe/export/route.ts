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
      include: {
        denuncia: true,
        creado_por: { include: { rol: true } },
      },
    });

    if (!informe) {
      return NextResponse.json(
        { error: "Informe no encontrado." },
        { status: 404 }
      );
    }

    const logoBytes = fs.readFileSync(
      path.join(
        process.cwd(),
        "public/images/LOGO-CONSEJO-DE-LA-MAGISTRATURA.png"
      )
    );
    const fontBytes = fs.readFileSync(
      path.join(process.cwd(), "public/fonts/DejaVuSans.ttf")
    );
    const boldFontBytes = fs.readFileSync(
      path.join(process.cwd(), "public/fonts/DejaVuSans-Bold.ttf")
    );

    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);

    const logoImage = await pdfDoc.embedPng(logoBytes);
    const font = await pdfDoc.embedFont(fontBytes);
    const boldFont = await pdfDoc.embedFont(boldFontBytes);

    let page = pdfDoc.addPage();
    const { width, height } = page.getSize();
    const margins = { top: 50, bottom: 70, left: 70, right: 70 };
    let y = height - margins.top;

    const logoDims = logoImage.scale(0.015);
    page.drawImage(logoImage, {
      x: width - margins.right - logoDims.width,
      y: y - logoDims.height + 20,
      width: logoDims.width,
      height: logoDims.height,
    });

    y -= 60;

    const title = `INFORME N°${
      informe.denuncia.codigo_denuncia.split("-")[2]
    }/2025`;
    const subtitle = "UNIDAD DE CONTROL Y FISCALIZACIÓN";
    const titleWidth = boldFont.widthOfTextAtSize(title, 12);
    const subtitleWidth = font.widthOfTextAtSize(subtitle, 11);

    page.drawText(title, {
      x: (width - titleWidth) / 2,
      y: y,
      font: boldFont,
      size: 12,
    });
    y -= 15;

    page.drawText(subtitle, {
      x: (width - subtitleWidth) / 2,
      y: y,
      font,
      size: 11,
    });
    y -= 40;

    const labelX = margins.left;
    const valueX = margins.left + 60;
    const fieldSpacing = 25;

    const drawWrappedText = (
      text: string,
      x: number,
      y: number,
      font: PDFFont,
      size: number,
      maxWidth: number,
      lineHeight: number
    ) => {
      const lines = text.split("\n");
      let currentY = y;
      for (const line of lines) {
        page.drawText(line, {
          x,
          y: currentY,
          font,
          size,
          color: rgb(0, 0, 0),
        });
        currentY -= lineHeight;
      }
      return currentY;
    };

    page.drawText("A:", { x: labelX, y, font: boldFont, size: 11 });
    let yAfterA = drawWrappedText(
      `${
        informe.destinatario_nombre
      }\n${informe.destinatario_cargo.toUpperCase()}`,
      valueX,
      y,
      font,
      11,
      width - valueX - margins.right,
      14
    );
    y -= fieldSpacing * 2;

    page.drawText("DE:", { x: labelX, y, font: boldFont, size: 11 });
    const rolFormateado = getFullRoleName(informe.creado_por.rol.nombre)
      .replace(/_/g, " ")
      .toUpperCase();
    let yAfterDe = drawWrappedText(
      `${informe.creado_por.nombre}\n${rolFormateado}`,
      valueX,
      y,
      font,
      11,
      width - valueX - margins.right,
      14
    );
    y -= fieldSpacing * 2;

    page.drawText("REF.:", { x: labelX, y, font: boldFont, size: 11 });
    const refMaxWidth = width - valueX - margins.right;
    const words = informe.referencia.split(" ");
    let refLine = "";
    let refY = y;

    for (const w of words) {
      const test = refLine + w + " ";
      if (font.widthOfTextAtSize(test, 11) > refMaxWidth && refLine.length) {
        page.drawText(refLine, { x: valueX, y: refY, font, size: 11 });
        refY -= 14;
        refLine = w + " ";
      } else {
        refLine = test;
      }
    }
    if (refLine) {
      page.drawText(refLine, { x: valueX, y: refY, font, size: 11 });
      refY -= 14;
    }

    y = refY - fieldSpacing + 14;

    page.drawText("FECHA:", { x: labelX, y, font: boldFont, size: 11 });
    drawWrappedText(
      `Trinidad, ${new Date(informe.fecha_creacion).toLocaleDateString(
        "es-ES",
        { day: "2-digit", month: "long", year: "numeric" }
      )}`,
      valueX,
      y,
      font,
      11,
      width - valueX - margins.right,
      14
    );
    y -= 10;

    const lineY = y - 10;
    page.drawLine({
      start: { x: margins.left, y: lineY },
      end: { x: width - margins.right, y: lineY },
      thickness: 0.5,
      color: rgb(0, 0, 0),
    });
    y = lineY - 30;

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

    const sections = [
      { title: "I.- ANTECEDENTES.-", content: informe.antecedentes },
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
        "Content-Disposition": `attachment; filename="Informe-Final-${informe.denuncia.codigo_denuncia}.pdf"`,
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
