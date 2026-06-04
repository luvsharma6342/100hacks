'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

export default function LoginHandler() {
    const searchParams = useSearchParams();

    // Example: Handle potential error or redirect messages from NextAuth
    const error = searchParams.get('error');
    const callbackUrl = searchParams.get('callbackUrl');

    useEffect(() => {
        if (error) {
            console.error('Authentication error:', error);
            // Optional: trigger a toast notification or alert here
        }
    }, [error]);

    return (
        <div className="hidden">
            {/* This component handles search parameter logic.
        The UI rendering is handled by the parent page component. 
      */}
        </div>
    );
}