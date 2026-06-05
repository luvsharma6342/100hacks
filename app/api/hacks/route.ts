import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth"; // Your auth session helper
import { cache } from "@/lib/redis";

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const category = searchParams.get("category") || "new";
        const myHacks = searchParams.get("myHacks") === "true";
        const session = await getSession();

        const user = session?.user?.email
            ? await prisma.user.findUnique({ where: { email: session.user.email } })
            : null;

        const isPaid = user?.plan === "PAID";

        // Auth guard for myHacks
        if (myHacks && !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        // Premium guard
        if (!myHacks && category === "top" && !isPaid) {
            return NextResponse.json({ error: "Upgrade required" }, { status: 403 });
        }

        // Cache check
        const cacheKey = `hacks:feed:category:${category}:myHacks:${myHacks}:user:${user?.id || "anon"}`;
        const cachedData = await cache.get(cacheKey);
        if (cachedData) {
            return NextResponse.json(JSON.parse(cachedData));
        }

        const limit = !myHacks && !isPaid && (category === "hot" || category === "new") ? 5 : undefined;

        let whereClause: any = {};
        if (myHacks) {
            whereClause = { userId: user!.id };
        } else if (category === "hot") {
            const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            whereClause = { createdAt: { gte: sevenDaysAgo } };
        }

        const includeClause: any = {
            _count: { select: { votes: true } }
        };
        if (user?.id) {
            includeClause.votes = {
                where: { userId: user.id },
                select: { type: true }
            };
        }

        const hacks = await prisma.post.findMany({
            where: whereClause,
            // Logic: myHacks and new get createdAt: desc, others get voteScore: desc
            orderBy: (myHacks || category === "new")
                ? { createdAt: "desc" }
                : { voteScore: "desc" },
            take: limit,
            include: includeClause
        });

        // Store in cache for 5 minutes (300 seconds)
        await cache.set(cacheKey, JSON.stringify(hacks), 300);

        return NextResponse.json(hacks);
    } catch (error) {
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    const session = await getSession();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { title, description } = await req.json();
    if (!title || !description) {
        return NextResponse.json({ error: "Title and description are required" }, { status: 400 });
    }
    const user = await prisma.user.findUnique({ where: { email: session.user.email as string } });
    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const hack = await prisma.post.create({ data: { title, description, userId: user.id } });

    // Invalidate cached feeds
    await cache.invalidatePattern("hacks:feed:*");

    return NextResponse.json(hack);
}