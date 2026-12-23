import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { EMAIL, password } from "@/lib/fields";
import { signup } from "../actions";

export const metadata = { title: "Create account" };

export default function Signup() {
  return (
    <>
      <h1 className="text-xl font-semibold">Create your account</h1>
      <AuthForm action={signup} fields={[EMAIL, password("new-password")]} submit="Create account" />
      <Link className="text-sm font-medium underline" href="/login">I already have an account</Link>
    </>
  );
}
