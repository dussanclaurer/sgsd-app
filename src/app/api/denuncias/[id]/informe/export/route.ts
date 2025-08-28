// app/api/denuncias/[id]/informe/export/route.ts

import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

const verifyToken = (token: string) => {
    try {
        return jwt.verify(token, process.env.JWT_SECRET || 'default-secret-key');
    } catch (error) {
        return null;
    }
};

export async function GET(request: Request, context: { params: { id: string } }) {
    const token = request.headers.get('Authorization')?.split(' ')[1];
    if (!token || !verifyToken(token)) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    try {
        const denunciaId = context.params.id;
        const informe = await prisma.informeFinal.findUnique({
            where: { denuncia_id: denunciaId },
            include: { denuncia: true }, 
        });

        if (!informe) {
            return NextResponse.json({ error: 'Informe no encontrado.' }, { status: 404 });
        }

        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage();
        const { width, height } = page.getSize();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

        let y = height - 50; 

        page.drawText(`INFORME N° XX/2025`, { x: 50, y, font: boldFont, size: 16 });
        page.drawText(`CAUSA N° ${informe.denuncia.codigo_denuncia}`, { x: width - 200, y, font: boldFont, size: 12 });
        y -= 40;

        const drawTextWithWrapping = (text: string, options: { x: number; y: number; font: any; size: number; maxWidth: number; lineHeight: number }) => {
            const words = text.split(' ');
            let line = '';
            for (const word of words) {
                const testLine = line + word + ' ';
                const textWidth = options.font.widthOfTextAtSize(testLine, options.size);
                if (textWidth > options.maxWidth && line.length > 0) {
                    page.drawText(line, { x: options.x, y: options.y, font: options.font, size: options.size, color: rgb(0.2, 0.2, 0.2) });
                    options.y -= options.lineHeight;
                    line = word + ' ';
                } else {
                    line = testLine;
                }
            }
            page.drawText(line, { x: options.x, y: options.y, font: options.font, size: options.size, color: rgb(0.2, 0.2, 0.2) });
            return options.y - options.lineHeight;
        };

        const sections = [
            { title: '1.- ANTECEDENTES.-', content: informe.antecedentes },
            { title: 'II. MARCO NORMATIVO.-', content: informe.marco_normativo },
            { title: 'III. ANÁLISIS Y DESARROLLO DEL CASO.-', content: informe.analisis_desarrollo },
            { title: 'IV. CONCLUSIONES.-', content: informe.conclusiones },
            { title: 'V. RECOMENDACIÓN.-', content: informe.recomendaciones },
        ];

        for (const section of sections) {
            page.drawText(section.title, { x: 50, y, font: boldFont, size: 12 });
            y -= 20;
            y = drawTextWithWrapping(section.content, { x: 60, y, font, size: 11, maxWidth: width - 120, lineHeight: 15 });
            y -= 25; 
        }

        const pdfBytes = await pdfDoc.save();
        const pdfBuffer = Buffer.from(pdfBytes);

        return new NextResponse(pdfBuffer, {
            status: 200,
            headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': `attachment; filename="Informe-${informe.denuncia.codigo_denuncia}.pdf"`,

            },
        });

    } catch (error) {
        console.error("Error al generar el PDF:", error);
        return NextResponse.json({ error: 'Error interno al generar el PDF.' }, { status: 500 });
    }
}