"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";

interface Hack {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  voteScore: number;
  userId: string;
  user: {
    name: string | null;
    email: string;
  };
  votes: Array<{ type: "UPVOTE" | "DOWNVOTE" }>;
  _count: {
    votes: number;
  };
}

export default function HackDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: session } = useSession();
  const { showToast } = useToast();

  const [hack, setHack] = useState<Hack | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userVote, setUserVote] = useState<"UPVOTE" | "DOWNVOTE" | null>(null);
  const [voteScore, setVoteScore] = useState(0);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchHackDetails = async () => {
    try {
      const res = await fetch(`/api/hacks/${id}`);
      if (res.ok) {
        const data = await res.json();
        setHack(data);
        setVoteScore(data.voteScore);
        if (data.votes && data.votes.length > 0) {
          setUserVote(data.votes[0].type);
        }
      } else {
        setError("Hack not found or failed to load.");
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHackDetails();
  }, [id]);

  const handleVote = async (type: "UPVOTE" | "DOWNVOTE") => {
    if (!session) {
      router.push(`/login?callbackUrl=/hacks/${id}`);
      return;
    }

    try {
      const res = await fetch(`/api/hacks/${id}/vote`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type }),
      });

      if (res.ok) {
        const data = await res.json();
        setVoteScore(data.voteScore);
        setUserVote(data.type); // "UPVOTE", "DOWNVOTE", or null
      } else {
        const errData = await res.json();
        alert(errData.error || "Failed to vote.");
      }
    } catch (err) {
      console.error(err);
      alert("An error occurred while voting.");
    }
  };

  const handleDelete = () => {
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/hacks/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        showToast("Hack deleted successfully");
        router.push("/profile");
      } else {
        showToast("Failed to delete.", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("An error occurred while deleting.", "error");
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-white">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent"></div>
      </div>
    );
  }

  if (error || !hack) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 text-white px-4 text-center">
        <h2 className="text-2xl font-bold text-red-400">{error || "Hack not found"}</h2>
        <Link href="/" className="mt-4 text-violet-400 hover:underline">
          Go back home
        </Link>
      </div>
    );
  }

  const isAuthor = session?.user?.email === hack.user.email;

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-white">
      {/* Background patterns */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none opacity-30"></div>
      <div className="absolute top-0 right-1/4 w-[350px] h-[350px] bg-violet-600/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl font-extrabold tracking-tighter bg-gradient-to-r from-violet-400 via-fuchsia-400 to-pink-500 bg-clip-text text-transparent">
              100HACKS
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              Browse Home
            </Link>
            {session ? (
              <Link
                href="/profile"
                className="rounded-full border border-zinc-800 bg-zinc-900/50 px-4 py-2 text-sm font-medium hover:bg-zinc-800 transition-all"
              >
                Profile
              </Link>
            ) : (
              <Link
                href="/login"
                className="rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold hover:from-violet-500 hover:to-indigo-500 shadow-md transition-all"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Details Container */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-12 z-10">

        {/* Navigation */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-zinc-100 mb-8 transition-colors group"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="w-4 h-4 group-hover:-translate-x-1 transition-transform"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
          </svg>
          Back to Hacks
        </Link>

        {/* Hack Card */}
        <article className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-800/80 rounded-2xl p-6 sm:p-8 shadow-2xl">

          {/* Header Info */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 pb-6 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-100">
                {hack.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-zinc-400">
                <span className="flex items-center gap-1">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 text-zinc-500">
                    <path d="M10 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3.465 14.493a1.23 1.23 0 0 0 .41 1.412A9.957 9.957 0 0 0 10 18c2.31 0 4.438-.784 6.131-2.1.29-.228.4-.627.204-.928-1.077-1.657-3.08-2.772-5.462-2.772-2.383 0-4.385 1.115-5.463 2.772Z" />
                  </svg>
                  {hack.user.name || "Anonymous User"}
                </span>
                <span>•</span>
                <span>{new Date(hack.createdAt).toLocaleDateString()}</span>
                {isAuthor && (
                  <>
                    <span>•</span>
                    <span className="rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium text-violet-400 border border-violet-500/20">
                      Your Hack
                    </span>
                  </>
                )}
              </div>
            </div>

            {isAuthor && (
              <button
                onClick={handleDelete}
                className="rounded-lg border border-red-950 bg-red-950/20 hover:bg-red-950/50 px-4 py-2 text-xs font-semibold text-red-400 transition-all cursor-pointer"
              >
                Delete Hack
              </button>
            )}
          </div>

          {/* Description / Content */}
          <div className="prose prose-invert max-w-none text-zinc-300 text-base sm:text-lg leading-relaxed whitespace-pre-wrap mb-8">
            {hack.description}
          </div>

          {/* Voting Action Area */}
          <div className="flex items-center justify-between border-t border-zinc-800 pt-6">
            <span className="text-sm font-medium text-zinc-400">
              Was this hack helpful?
            </span>
            <div className="flex items-center gap-1 bg-zinc-950/50 border border-zinc-850 rounded-xl p-1">
              <button
                onClick={() => handleVote("UPVOTE")}
                className={`p-2 rounded-lg hover:bg-zinc-800 transition-all ${userVote === "UPVOTE" ? "text-emerald-500 bg-emerald-500/10" : "text-zinc-400 cursor-pointer"
                  }`}
                title="Helpful (Upvote)"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                  <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.707-8.707-3-3a1 1 0 0 0-1.414 0l-3 3a1 1 0 0 0 1.414 1.414L9 9.414V13a1 1 0 1 0 2 0V9.414l1.293 1.293a1 1 0 0 0 1.414-1.414Z" clipRule="evenodd" />
                </svg>
              </button>

              <span className={`px-2.5 text-sm font-bold min-w-[20px] text-center ${voteScore > 0 ? "text-emerald-400" : voteScore < 0 ? "text-red-400" : "text-zinc-300"
                }`}>
                {voteScore}
              </span>

              <button
                onClick={() => handleVote("DOWNVOTE")}
                className={`p-2 rounded-lg hover:bg-zinc-800 transition-all cursor-pointer ${userVote === "DOWNVOTE" ? "text-red-500 bg-red-500/10" : "text-zinc-400"
                  }`}
                title="Not helpful (Downvote)"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                  <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm1-11v6.586l1.293-1.293a1 1 0 0 1 1.414 1.414l-3 3a1 1 0 0 1-1.414 0l-3-3a1 1 0 0 1 1.414-1.414L9 12.586V7a1 1 0 1 1 2 0Z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </article>
      </main>

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Delete Hack"
        message="Are you sure you want to delete"
        confirmText="Yes"
        cancelText="No"
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteConfirm(false)}
        isLoading={isDeleting}
      />
    </div>
  );
}
