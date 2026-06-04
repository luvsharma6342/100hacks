import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSession();

    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          }
        },
        votes: session?.user?.id ? {
          where: { userId: session.user.id },
          select: { type: true }
        } : false,
        _count: { select: { votes: true } }
      }
    });

    if (!post) {
      return NextResponse.json({ error: "Hack not found" }, { status: 404 });
    }

    return NextResponse.json(post);
  } catch (error) {
    console.error("Fetch hack detail error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const post = await prisma.post.findUnique({
      where: { id }
    });

    if (!post) {
      return NextResponse.json({ error: "Hack not found" }, { status: 404 });
    }

    // Verify ownership
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user || post.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.post.delete({
      where: { id }
    });

    return NextResponse.json({ message: "Hack deleted successfully" });
  } catch (error) {
    console.error("Delete hack error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
