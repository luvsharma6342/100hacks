// app/verify-email/success/page.tsx
"use client"

export default function VerifyEmailFirstPage() {

    return (
        <div className="flex min-h-screen flex-col bg-zinc-950 text-white font-sans">
            {/* Background Gradients */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none opacity-30"></div>
            <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-violet-600/10 rounded-full blur-[150px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[150px] pointer-events-none"></div>
            {/* Place text in the absolute center of the page */}

            <div className="flex flex-col items-center justify-center h-screen">
                <h1 className="text-3xl font-bold mb-2">We have sent a mail, Verify your email to continue</h1>
                <p className="text-xl">Please check your inbox...</p>
            </div>
        </div>
    );
}