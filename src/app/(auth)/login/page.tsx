import { LoginForm } from "@/components/auth-forms";
import { isGoogleEnabled } from "@/lib/auth";

export const metadata = { title: "Log in" };

export default function Page() {
  return <LoginForm google={isGoogleEnabled()} />;
}
