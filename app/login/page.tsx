import { Suspense } from "react";
import LoginHandler from "@/components/LoginHandler";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginHandler />
    </Suspense>
  );
}