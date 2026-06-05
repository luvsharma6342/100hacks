import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
    try {
        const { searchParams } =
            new URL(req.url);

        const token =
            searchParams.get("token");

        if (!token) {
            return NextResponse.json(
                { success: false },
                { status: 400 }
            );
        }

        const payload = jwt.verify(
            token,
            process.env.JWT_SECRET!
        ) as {
            userId: string;
        };

        await prisma.user.update({
            where: {
                id: payload.userId,
            },
            data: {
                emailVerified: true,
                verifiedAt: new Date(),
            },
        });

        return NextResponse.redirect(
            `${process.env.NEXT_PUBLIC_APP_URL}/verify-email/success`
        );
    } catch {
        return NextResponse.redirect(
            `${process.env.NEXT_PUBLIC_APP_URL}/verify-email/error`
        );
    }
}