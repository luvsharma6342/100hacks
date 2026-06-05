"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";

interface Hack {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  voteScore: number;
}

export default function ProfilePage() {
  const router = useRouter();
  const { data: session, status, update } = useSession();
  const { showToast } = useToast();

  const [hacks, setHacks] = useState<Hack[]>([]);
  const [loadingHacks, setLoadingHacks] = useState(true);
  const [error, setError] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [deleteHackId, setDeleteHackId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Auth protection
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=/profile");
    }
  }, [status, router]);

  // Fetch user's own hacks
  const fetchMyHacks = async () => {
    try {
      const res = await fetch("/api/hacks?myHacks=true");
      if (res.ok) {
        const data = await res.json();
        setHacks(data);
      } else {
        setError("Failed to fetch your hacks.");
      }
    } catch (err) {
      console.error(err);
      setError("An error occurred while loading hacks.");
    } finally {
      setLoadingHacks(false);
    }
  };

  useEffect(() => {
    if (status === "authenticated") {
      fetchMyHacks();
    }
  }, [status]);

  const handleDelete = (id: string) => {
    setDeleteHackId(id);
  };

  const handleConfirmDelete = async () => {
    if (!deleteHackId) return;
    setIsDeleting(true);

    try {
      const res = await fetch(`/api/hacks/${deleteHackId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setHacks(hacks.filter((hack) => hack.id !== deleteHackId));
        showToast("Hack deleted successfully");
      } else {
        showToast("Failed to delete the hack.", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("An error occurred while deleting.", "error");
    } finally {
      setIsDeleting(false);
      setDeleteHackId(null);
    }
  };

  // Razorpay Upgrade Integration
  const handleUpgrade = async () => {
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

      // Open Razorpay Checkout modal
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
              alert("Congratulations! You are now a Premium user!");
              await update(); // refresh session data
              router.refresh();
            } else {
              alert("Signature verification failed.");
            }
          } catch (e) {
            console.error(e);
            alert("Verification error occurred.");
          }
        },
        prefill: {
          name: session?.user?.name || "",
          email: session?.user?.email || "",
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

  // Razorpay Local Testing Bypass shortcut for developers
  const handleBypassUpgrade = async () => {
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
        await update(); // refresh session data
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

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-white">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent"></div>
      </div>
    );
  }

  const isPaid = (session?.user as any)?.plan === "PAID";

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-white">
      {/* Background patterns */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none opacity-30"></div>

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
              Browse
            </Link>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="rounded-full border border-zinc-800 bg-zinc-900/50 px-4 py-2 text-sm font-medium hover:bg-zinc-800 transition-all cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Profile Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-12 z-10 grid grid-cols-1 md:grid-cols-3 gap-8">

        {/* User Card */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-zinc-900/40 backdrop-blur-xl border border-zinc-800/80 rounded-2xl p-6 shadow-xl">
            <h2 className="text-xl font-bold text-zinc-100 mb-4">Account Profile</h2>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Name</p>
                <p className="text-zinc-200 font-medium mt-0.5">{session?.user?.name || "Anonymous User"}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Email Address</p>
                <p className="text-zinc-200 font-medium mt-0.5">{session?.user?.email}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Subscription</p>
                <div className="flex items-center gap-2 mt-1">
                  {isPaid ? (
                    <span className="inline-flex items-center rounded-full bg-violet-500/10 px-2.5 py-0.5 text-xs font-semibold text-violet-400 border border-violet-500/20">
                      ★ Premium Plan
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs font-semibold text-zinc-400 border border-zinc-700">
                      Free Plan
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Premium CTA Box */}
          {!isPaid && (
            <div className="relative overflow-hidden bg-gradient-to-br from-violet-950/60 to-zinc-900/40 backdrop-blur-xl border border-violet-500/30 rounded-2xl p-6 shadow-xl">
              <div className="absolute top-0 right-0 w-[120px] h-[120px] bg-violet-600/10 rounded-full blur-2xl pointer-events-none"></div>
              <h3 className="text-lg font-bold text-zinc-100 mb-2">Upgrade to Premium</h3>
              <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                Unlock full access to the "Top" hacks category and view unlimited hacks in all feeds. One-time payment of ₹100.
              </p>
              <div className="space-y-2">
                <button
                  onClick={handleUpgrade}
                  disabled={paymentLoading}
                  className="w-full rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-violet-500 disabled:opacity-50 transition-all duration-300"
                >
                  {paymentLoading ? "Initializing..." : "Upgrade Now (₹100)"}
                </button>

                {/* Developer bypass helper */}
                <button
                  onClick={handleBypassUpgrade}
                  disabled={paymentLoading}
                  className="w-full rounded-xl border border-zinc-800 hover:border-zinc-700 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-all"
                >
                  [Dev Only] Quick Bypass Payment
                </button>
              </div>
            </div>
          )}
        </div>

        {/* My Hacks List */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-zinc-900/20 border border-zinc-800/80 rounded-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-zinc-100">My Uploaded Hacks</h2>
              <Link
                href="/create"
                className="rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-semibold hover:from-violet-500 hover:to-indigo-500 shadow-md transition-all"
              >
                + New Hack
              </Link>
            </div>

            {error && (
              <div className="rounded-lg bg-red-950/50 border border-red-800/50 p-4 text-sm text-red-400 mb-6">
                {error}
              </div>
            )}

            {loadingHacks ? (
              <div className="flex py-12 justify-center">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-violet-500 border-t-transparent"></div>
              </div>
            ) : hacks.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-zinc-800 rounded-xl">
                <p className="text-zinc-500 text-sm">You haven't uploaded any hacks yet.</p>
                <Link
                  href="/create"
                  className="mt-3 inline-block text-sm text-violet-400 hover:underline"
                >
                  Share your first hack
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {hacks.map((hack) => (
                  <div
                    key={hack.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 bg-zinc-900/40 border border-zinc-800/80 rounded-xl hover:border-zinc-700 transition-all gap-4"
                  >
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/hacks/${hack.id}`}
                        className="text-base font-bold text-zinc-200 hover:text-violet-400 transition-colors line-clamp-1"
                      >
                        {hack.title}
                      </Link>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-zinc-500">
                        <span>Score: {hack.voteScore}</span>
                        <span>•</span>
                        <span>{new Date(hack.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/hacks/${hack.id}`}
                        className="rounded-lg border border-zinc-800 hover:bg-zinc-800 px-3 py-1.5 text-xs font-medium transition-all"
                      >
                        View
                      </Link>
                      <button
                        onClick={() => handleDelete(hack.id)}
                        className="rounded-lg border border-red-950 bg-red-950/20 hover:bg-red-950/50 px-3 py-1.5 text-xs font-medium text-red-400 transition-all"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <ConfirmDialog
        isOpen={deleteHackId !== null}
        title="Delete Hack"
        message="Are you sure you want to delete"
        confirmText="Yes"
        cancelText="No"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteHackId(null)}
        isLoading={isDeleting}
      />
    </div>
  );
}
