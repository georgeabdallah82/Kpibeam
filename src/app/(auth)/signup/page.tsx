import { SignupForm } from "@/components/auth-forms";
import { isGoogleEnabled } from "@/lib/auth";

export const metadata = { title: "Create account" };

export default function Page() {
  return <SignupForm google={isGoogleEnabled()} />;
}
