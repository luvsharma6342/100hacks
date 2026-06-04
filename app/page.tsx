"use client";

import React, { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Hack {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  voteScore: number;
  user: {
    name: string | null;
    email: string;
  };
  votes: Array<{ type: "UPVOTE" | "DOWNVOTE" }>;
  _count: {
    votes: number;
  };
}

export default function LandingPage() {
  const router = useRouter();
  const { data: session, status, update } = useSession();

  const [category, setCategory] = useState<"hot" | "new" | "top">("new");
  const [hacks, setHacks] = useState<Hack[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);

  const isPaid = (session?.user as any)?.plan === "PAID";

  const fetchHacks = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/hacks?category=${category}?myHacks=false`);
      if (res.ok) {
        const data = await res.json();
        setHacks(data);
      } else {
        const errData = await res.json();
        setError(errData.error || "Failed to load hacks.");
        setHacks([]);
      }
    } catch (err) {
      console.error(err);
      setError("An error occurred while loading hacks.");
      setHacks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // If user clicks "Top" tab and is not paid, we don't fetch (shows lock screen directly)
    if (category === "top" && !isPaid) {
      setHacks([]);
      setLoading(false);
      return;
    }
    fetchHacks();
  }, [category, isPaid]);

  // Truncate helper to limit visible text to less than 30 words
  const getTruncatedDescription = (text: string) => {
    const words = text.split(/\s+/);
    if (words.length <= 25) return text;
    return words.slice(0, 25).join(" ") + " ...";
  };

  const handleVote = async (hackId: string, type: "UPVOTE" | "DOWNVOTE") => {
    if (!session) {
      router.push(`/login?callbackUrl=/`);
      return;
    }

    try {
      const res = await fetch(`/api/hacks/${hackId}/vote`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type }),
      });

      if (res.ok) {
        const data = await res.json();
        // Update the score and active vote in local state
        setHacks(
          hacks.map((h) => {
            if (h.id === hackId) {
              return {
                ...h,
                voteScore: data.voteScore,
                votes: data.type ? [{ type: data.type }] : [],
              };
            }
            return h;
          })
        );
      } else {
        const errData = await res.json();
        alert(errData.error || "Failed to vote.");
      }
    } catch (err) {
      console.error(err);
      alert("An error occurred while voting.");
    }
  };

  // Razorpay Payment checkout
  const handleUpgrade = async () => {
    if (!session) {
      router.push("/login?callbackUrl=/");
      return;
    }

    setPaymentLoading(true);
    try {
      const res = await fetch("/api/payment/order", {
        method: "POST",
      });

      if (!res.ok) {
        const errData = await res.json();
        alert(errData.error || "Failed to create order");
        setPaymentLoading(false);
        return;
      }

      const orderData = await res.json();

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "100HACKS Premium",
        description: "Unlock all categories & full hacks",
        order_id: orderData.id,
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch("/api/payment/verify", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              alert("Payment verified! Premium unlocked.");
              await update(); // refresh NextAuth session
              window.location.reload();
            } else {
              alert("Signature verification failed.");
            }
          } catch (e) {
            console.error(e);
            alert("Verification error occurred.");
          }
        },
        prefill: {
          name: session.user?.name || "",
          email: session.user?.email || "",
        },
        theme: {
          color: "#7c3aed",
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (error) {
      console.error("Payment failed", error);
      alert("Payment checkout failed to open.");
    } finally {
      setPaymentLoading(false);
    }
  };

  // Developer bypass upgrade
  const handleBypassUpgrade = async () => {
    if (!session) {
      router.push("/login?callbackUrl=/");
      return;
    }

    setPaymentLoading(true);
    try {
      const res = await fetch("/api/payment/order", {
        method: "POST",
      });

      if (!res.ok) {
        const errData = await res.json();
        alert(errData.error || "Failed to create order");
        setPaymentLoading(false);
        return;
      }

      const orderData = await res.json();

      const verifyRes = await fetch("/api/payment/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          razorpay_order_id: orderData.id,
          razorpay_payment_id: "pay_bypass_" + Date.now(),
          razorpay_signature: "bypass-signature",
        }),
      });

      const verifyData = await verifyRes.json();
      if (verifyData.success) {
        alert("Bypassed Checkout: Premium account unlocked!");
        await update(); // refresh NextAuth session
        window.location.reload();
      } else {
        alert("Bypass failed.");
      }
    } catch (e) {
      console.error(e);
      alert("Bypass verification error.");
    } finally {
      setPaymentLoading(false);
    }
  };

  // Filter hacks client-side by search query
  const filteredHacks = hacks.filter(
    (hack) =>
      hack.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      hack.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-white font-sans">
      {/* Background Gradients */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none opacity-30"></div>
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-violet-600/10 rounded-full blur-[150px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[150px] pointer-events-none"></div>

      {/* Navbar Header */}
      <header className="sticky top-0 z-40 w-full border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl font-extrabold tracking-tighter bg-gradient-to-r from-violet-400 via-fuchsia-400 to-pink-500 bg-clip-text text-transparent hover:opacity-90 transition-opacity">
              100HACKS
            </span>
          </Link>
          <div className="flex items-center gap-4">
            {session ? (
              <>
                <Link
                  href="/create"
                  className="hidden sm:inline-flex items-center rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:from-violet-500 hover:to-indigo-500 transition-all shadow-lg shadow-violet-900/20"
                >
                  + Share a Hack
                </Link>
                <Link
                  href="/profile"
                  className="rounded-full border border-zinc-800 bg-zinc-900/50 px-4 py-2 text-sm font-medium hover:bg-zinc-800 transition-all"
                >
                  My Profile
                </Link>
                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="hidden md:inline-block text-sm text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm font-semibold text-zinc-300 hover:text-white transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:from-violet-500 hover:to-indigo-500 transition-all shadow-md"
                >
                  Sign Up Free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main hero and feeds */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-12 z-10 space-y-10">

        {/* Hero Banner */}
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-zinc-100 via-zinc-200 to-zinc-500 bg-clip-text text-transparent">
            Smart Hacks for Everyday Tasks
          </h1>
          <p className="text-base sm:text-lg text-zinc-400">
            A community-driven directory of life hacks, shortcuts, and clever tricks to boost efficiency.
          </p>
        </div>

        {/* Create button on mobile */}
        {session && (
          <div className="flex sm:hidden justify-center">
            <Link
              href="/create"
              className="w-full text-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 text-sm font-semibold text-white shadow-lg"
            >
              + Share a Hack
            </Link>
          </div>
        )}

        {/* Filter & Category Tabs Container */}
        <div className="bg-zinc-900/30 border border-zinc-800/80 rounded-2xl p-4 sm:p-6 shadow-xl">

          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-850 pb-5 mb-6">

            {/* Category Tabs */}
            <div className="flex bg-zinc-950/60 p-1 border border-zinc-850 rounded-xl max-w-xs">
              {(["new", "hot", "top"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setCategory(t)}
                  className={`flex-1 rounded-lg px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${category === t
                    ? "bg-violet-600 text-white shadow"
                    : "text-zinc-400 hover:text-zinc-200"
                    }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Client-side Search input */}
            {!(category === "top" && !isPaid) && (
              <div className="relative max-w-sm w-full">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-zinc-500">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m21-21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                  </svg>
                </span>
                <input
                  type="text"
                  placeholder="Search hacks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-zinc-850 bg-zinc-950/60 pl-10 pr-4 py-2 text-sm text-zinc-200 placeholder-zinc-500 focus:border-violet-500 focus:outline-none transition-all"
                />
              </div>
            )}
          </div>

          {/* Locked Content Screen (Premium Overlay for Top Tab) */}
          {category === "top" && !isPaid && (
            <div className="flex flex-col items-center justify-center text-center py-20 px-6 bg-zinc-950/40 rounded-xl border border-dashed border-violet-500/20 max-w-xl mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-violet-600/10 border border-violet-500/30 flex items-center justify-center mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7 text-violet-400">
                  <path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 0 0-5.25 5.25v3a3 3 0 0 0-3 3v6.75a3 3 0 0 0 3 3h10.5a3 3 0 0 0 3-3v-6.75a3 3 0 0 0-3-3v-3c0-2.9-2.35-5.25-5.25-5.25Zm3.75 8.25v-3a3.75 3.75 0 1 0-7.5 0v3h7.5Z" clipRule="evenodd" />
                </svg>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-zinc-100 to-zinc-400 bg-clip-text text-transparent">
                Unlock Premium Categories
              </h2>
              <p className="mt-3 text-sm text-zinc-400 leading-relaxed max-w-sm">
                Viewing hacks in the <strong className="text-violet-400 font-semibold">Top</strong> category is a premium feature. Buy our plan for a small one-time payment of ₹100.
              </p>

              <div className="mt-8 w-full space-y-3">
                {session ? (
                  <>
                    <button
                      onClick={handleUpgrade}
                      disabled={paymentLoading}
                      className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/30 hover:from-violet-500 hover:to-indigo-500 transition-all duration-300 disabled:opacity-50"
                    >
                      {paymentLoading ? "Setting up Payment..." : "Upgrade Now for ₹100"}
                    </button>
                    <button
                      onClick={handleBypassUpgrade}
                      className="w-full rounded-xl border border-zinc-800 py-2.5 text-xs text-zinc-400 hover:text-zinc-200 transition-all"
                    >
                      [Dev Bypass Mode] Get Premium Instantly
                    </button>
                  </>
                ) : (
                  <Link
                    href="/login?callbackUrl=/"
                    className="block w-full text-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 text-sm font-semibold text-white shadow-lg"
                  >
                    Log In to Upgrade
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Hacks Content Display */}
          {!(category === "top" && !isPaid) && (
            <>
              {/* Info about Free Account Limits */}
              {!isPaid && (
                <div className="mb-4 bg-zinc-950/40 border border-zinc-850 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs text-zinc-400">
                  <p>
                    <span className="text-violet-400 font-semibold">Free Account Limit:</span> Showing maximum 5 hacks for "Hot" and "New" categories.
                  </p>
                  {session ? (
                    <button
                      onClick={handleUpgrade}
                      className="text-violet-400 font-bold hover:underline shrink-0 cursor-pointer"
                    >
                      Unlock All (₹100)
                    </button>
                  ) : (
                    <Link
                      href="/signup"
                      className="text-violet-400 font-bold hover:underline shrink-0"
                    >
                      Sign Up
                    </Link>
                  )}
                </div>
              )}

              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-3">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent"></div>
                  <span className="text-sm text-zinc-500 font-medium">Loading life hacks...</span>
                </div>
              ) : error ? (
                <div className="text-center py-16 text-red-400 text-sm font-medium">
                  {error}
                </div>
              ) : filteredHacks.length === 0 ? (
                <div className="text-center py-20 border border-dashed border-zinc-800 rounded-xl">
                  <p className="text-zinc-500 text-sm">No hacks found matching your query.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredHacks.map((hack) => {
                    const hasUpvoted = hack.votes?.[0]?.type === "UPVOTE";
                    const hasDownvoted = hack.votes?.[0]?.type === "DOWNVOTE";
                    return (
                      <div
                        key={hack.id}
                        className="flex flex-col justify-between p-6 bg-zinc-950/40 border border-zinc-850 hover:border-zinc-800 rounded-2xl hover:bg-zinc-950/80 transition-all duration-300 shadow"
                      >
                        <div>
                          {/* Card Header */}
                          <div className="flex items-start justify-between gap-4 mb-3">
                            <Link
                              href={`/hacks/${hack.id}`}
                              className="text-lg font-bold text-zinc-200 hover:text-violet-400 transition-colors line-clamp-2 leading-snug"
                            >
                              {hack.title}
                            </Link>
                          </div>

                          {/* Truncated Description */}
                          <p className="text-zinc-400 text-sm leading-relaxed mb-6">
                            {getTruncatedDescription(hack.description)}
                          </p>
                        </div>

                        {/* Card Footer & Action Area */}
                        <div className="flex items-center justify-between border-t border-zinc-900/60 pt-4 mt-auto">

                          {/* Voting Score Controls */}
                          <div className="flex items-center gap-0.5 bg-zinc-900/40 border border-zinc-850/60 rounded-xl p-0.5">
                            <button
                              onClick={() => handleVote(hack.id, "UPVOTE")}
                              className={`p-1.5 rounded-lg hover:bg-zinc-800 transition-all ${hasUpvoted ? "text-emerald-500 bg-emerald-500/10" : "text-zinc-500 hover:text-zinc-300"
                                }`}
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.707-8.707-3-3a1 1 0 0 0-1.414 0l-3 3a1 1 0 0 0 1.414 1.414L9 9.414V13a1 1 0 1 0 2 0V9.414l1.293 1.293a1 1 0 0 0 1.414-1.414Z" clipRule="evenodd" />
                              </svg>
                            </button>
                            <span className={`px-1.5 text-xs font-bold min-w-[16px] text-center ${hack.voteScore > 0 ? "text-emerald-400" : hack.voteScore < 0 ? "text-red-400" : "text-zinc-400"
                              }`}>
                              {hack.voteScore}
                            </span>
                            <button
                              onClick={() => handleVote(hack.id, "DOWNVOTE")}
                              className={`p-1.5 rounded-lg hover:bg-zinc-800 transition-all ${hasDownvoted ? "text-red-500 bg-red-500/10" : "text-zinc-500 hover:text-zinc-300"
                                }`}
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm1-11v6.586l1.293-1.293a1 1 0 0 1 1.414 1.414l-3 3a1 1 0 0 1-1.414 0l-3-3a1 1 0 0 1 1.414-1.414L9 12.586V7a1 1 0 1 1 2 0Z" clipRule="evenodd" />
                              </svg>
                            </button>
                          </div>

                          {/* Read More button */}
                          <Link
                            href={`/hacks/${hack.id}`}
                            className="text-xs font-bold text-violet-400 hover:text-violet-300 hover:underline flex items-center gap-1 transition-all"
                          >
                            View Details
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                            </svg>
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 bg-zinc-950 py-6 text-center text-xs text-zinc-600">
        <p>© 2026 100HACKS. Built for maximum daily efficiency.</p>
      </footer>
    </div>
  );
}
