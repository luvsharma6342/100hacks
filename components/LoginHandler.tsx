"use client";

import React, { useState, useEffect } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { status } = useSession();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // If already authenticated, redirect to home
    useEffect(() => {
        if (status === "authenticated") {
            router.push("/");
        }
    }, [status, router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email || !password) {
            setError("Please enter email and password.");
            return;
        }

        setError("");
        setLoading(true);

        try {
            const res = await signIn("credentials", {
                redirect: false,
                email,
                password,
            });

            if (res?.error) {
                switch (res.error) {
                    case "EMAIL_NOT_VERIFIED":
                        setError("Please verify your email.");
                        break;

                    default:
                        setError("Invalid email or password.");
                }
            } else {
                const callbackUrl = searchParams.get("callbackUrl") || "/";
                router.push(callbackUrl);
                router.refresh();
            }
        } catch (err) {
            console.error(err);
            setError("An unexpected error occurred. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-radial from-slate-900 via-zinc-950 to-black px-4 py-12 sm:px-6 lg:px-8 text-white">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none opacity-30"></div>

            <div className="w-full max-w-md space-y-8 z-10">
                <div className="flex flex-col items-center text-center">
                    <Link href="/" className="group flex items-center gap-2 mb-2">
                        <span className="text-3xl font-extrabold tracking-tighter bg-gradient-to-r from-violet-400 via-fuchsia-400 to-pink-500 bg-clip-text text-transparent group-hover:from-violet-300 group-hover:to-pink-400 transition-all duration-300">
                            100HACKS
                        </span>
                    </Link>
                    <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-100">
                        Sign in to your account
                    </h2>
                    <p className="mt-1 text-sm text-zinc-400">
                        Or{" "}
                        <Link
                            href="/signup"
                            className="font-medium text-violet-400 hover:text-violet-300 underline transition-colors"
                        >
                            create a free account
                        </Link>
                    </p>
                </div>

                <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800/80 rounded-2xl p-8 shadow-2xl shadow-violet-950/20">
                    <form className="space-y-6" onSubmit={handleSubmit}>
                        {error && (
                            <div className="rounded-lg bg-red-950/50 border border-red-800/50 p-4 text-sm text-red-400 animate-pulse">
                                {error}
                            </div>
                        )}

                        <div>
                            <label
                                htmlFor="email"
                                className="block text-sm font-semibold text-zinc-300"
                            >
                                Email address
                            </label>
                            <div className="mt-2">
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="block w-full rounded-xl border border-zinc-800 bg-zinc-950/50 px-4 py-3 text-zinc-100 placeholder-zinc-500 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500 sm:text-sm transition-all"
                                    placeholder="name@example.com"
                                />
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between">
                                <label
                                    htmlFor="password"
                                    className="block text-sm font-semibold text-zinc-300"
                                >
                                    Password
                                </label>
                            </div>
                            <div className="mt-2">
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="block w-full rounded-xl border border-zinc-800 bg-zinc-950/50 px-4 py-3 text-zinc-100 placeholder-zinc-500 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500 sm:text-sm transition-all"
                                    placeholder="••••••••"
                                />
                            </div>
                        </div>

                        <div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex w-full justify-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/30 hover:from-violet-500 hover:to-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform active:scale-95"
                            >
                                {loading ? (
                                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                                ) : (
                                    "Sign In"
                                )}
                            </button>
                        </div>
                    </form>

                    <div className="relative my-6">
                        <div className="absolute inset-0 flex items-center" aria-hidden="true">
                            <div className="w-full border-t border-zinc-800"></div>
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-[#18181b] px-2 text-zinc-500 font-medium">Or continue with</span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => signIn("google", { callbackUrl: searchParams.get("callbackUrl") || "/" })}
                        className="flex items-center justify-center gap-3 w-full rounded-xl border border-zinc-800 bg-zinc-950/40 hover:bg-zinc-900/60 px-4 py-3 text-sm font-semibold text-zinc-200 hover:text-white transition-all cursor-pointer transform active:scale-95 duration-200"
                    >
                        <svg className="h-5 w-5" viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">
                            <g transform="matrix(1, 0, 0, 1, 0, 0)">
                                <path d="M21.35,11.1H12v2.7h5.38c-0.24,1.28 -0.96,2.37 -2.04,3.1v2.58h3.3c1.93,-1.78 3.04,-4.4 3.04,-7.42c0,-0.34 -0.03,-0.66 -0.08,-0.96Z" fill="#4285F4" />
                                <path d="M12,20.7c2.35,0 4.32,-0.78 5.76,-2.12l-3.3,-2.58c-0.91,0.61 -2.08,0.97 -3.33,0.97c-2.56,0 -4.73,-1.73 -5.5,-4.06H2.21v2.66c1.44,2.87 4.41,4.82 7.89,4.82Z" fill="#34A853" />
                                <path d="M6.5,12.91c-0.2,-0.61 -0.31,-1.25 -0.31,-1.91c0,-0.66 0.11,-1.3 0.31,-1.91V6.43H2.21c-0.8,1.6 -1.26,3.4 -1.26,5.3c0,1.9 0.46,3.7 1.26,5.3l4.29,-3.12Z" fill="#FBBC05" />
                                <path d="M12,7.29c1.28,0 2.43,0.44 3.33,1.3l2.5,-2.5C16.32,4.82 14.35,4.03 12,4.03c-3.48,0 -6.45,1.95 -7.89,4.82l4.29,3.12c0.77,-2.33 2.94,-4.06 5.5,-4.06Z" fill="#EA4335" />
                            </g>
                        </svg>
                        <span>Google</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
