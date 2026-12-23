import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { EMAIL } from "@/lib/fields";
import { requestReset } from "../actions";

export const metadata = { title: "Reset password" };

export default function Forgot() {
  return (
    <>
      <h1 className="text-xl font-semibold">Reset your password</h1>
      <AuthForm action={requestReset} fields={[EMAIL]} submit="Send reset link" />
      <Link className="text-sm font-medium underline" href="/login">Back to sign in</Link>
    </>
  );
}
