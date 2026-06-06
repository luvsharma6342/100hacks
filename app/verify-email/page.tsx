// app/verify-email/success/page.tsx
"use client"

import { useSearchParams, redirect } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from 'sonner';

export default function VerifyEmailPage() {
    const [isVerified, setIsVerified] = useState<boolean>(false);

    const searchParams = useSearchParams();
    const token = searchParams.get("token");

    async function handleVerify() {
        if (!token) return;

        try {
            const response = await fetch(
                `/api/verify-email?token=${token}`
            );

            if (response.ok) {
                setIsVerified(true);
                toast.success('Email verified successfully!');
                setTimeout(() => {
                    redirect('/login');
                }, 3000);
            }
        } catch (err) {
            console.log(err);
            toast.error("Failed to verify email.");
        }
    }

    useEffect(() => {
        handleVerify();
    }, [token]);

    return (
        <div className="flex min-h-screen flex-col bg-zinc-950 text-white font-sans">
            {/* Background Gradients */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none opacity-30"></div>
            <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-violet-600/10 rounded-full blur-[150px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[150px] pointer-events-none"></div>
            {/* Place text in the absolute center of the page */}
            {
                !isVerified && (
                    <div className="flex flex-col items-center justify-center h-screen">
                        <h1 className="text-3xl font-bold mb-2">Verifying your email</h1>
                        <p className="text-xl">Please wait...</p>
                    </div>
                )
            }
            {
                isVerified && (
                    <div className="flex flex-col items-center justify-center h-screen">
                        <h1 className="text-3xl font-bold mb-2">✅ Email Verified</h1>
                        <p className="text-xl">Please wait, redirecting to login page...</p>
                    </div>
                )
            }
        </div>
    );
}