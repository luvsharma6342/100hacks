import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { cache } from "@/lib/redis";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id: postId } = await params;
    const { type } = await req.json(); // "UPVOTE" or "DOWNVOTE"

    if (type !== "UPVOTE" && type !== "DOWNVOTE") {
      return NextResponse.json({ error: "Invalid vote type" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const post = await prisma.post.findUnique({
      where: { id: postId }
    });

    if (!post) {
      return NextResponse.json({ error: "Hack not found" }, { status: 404 });
    }

    // Execute in transaction to ensure consistency
    const result = await prisma.$transaction(async (tx: any) => {
      // Find existing vote
      const existingVote = await tx.vote.findUnique({
        where: {
          userId_postId: {
            userId: user.id,
            postId: post.id
          }
        }
      });

      let scoreChange = 0;
      let action: "CREATED" | "UPDATED" | "DELETED";

      if (existingVote) {
        if (existingVote.type === type) {
          // User clicked the same button again, remove their vote
          await tx.vote.delete({
            where: { id: existingVote.id }
          });
          scoreChange = type === "UPVOTE" ? -1 : 1;
          action = "DELETED";
        } else {
          // User changed their vote (e.g. UPVOTE to DOWNVOTE)
          await tx.vote.update({
            where: { id: existingVote.id },
            data: { type }
          });
          scoreChange = type === "UPVOTE" ? 2 : -2;
          action = "UPDATED";
        }
      } else {
        // Create new vote
        await tx.vote.create({
          data: {
            type,
            userId: user.id,
            postId: post.id
          }
        });
        scoreChange = type === "UPVOTE" ? 1 : -1;
        action = "CREATED";
      }

      // Update denormalized score on the Post
      const updatedPost = await tx.post.update({
        where: { id: post.id },
        data: {
          voteScore: {
            increment: scoreChange
          }
        },
        select: {
          voteScore: true
        }
      });

      return {
        action,
        voteScore: updatedPost.voteScore,
        type: action === "DELETED" ? null : type
      };
    });

    // Invalidate cached feeds and details for this post
    await cache.invalidatePattern("hacks:feed:*");
    await cache.invalidatePattern(`hacks:detail:${postId}:*`);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Voting error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
