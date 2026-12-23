import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { EMAIL, password } from "@/lib/fields";
import { env } from "@/lib/env";
import { login, signInWithGoogle } from "../actions";

export const metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <>
      <h1 className="text-xl font-semibold">Sign in</h1>
      {error && <p role="alert" className="text-sm font-medium text-red-800">That sign-in link did not work. Request a new one.</p>}
      <AuthForm action={login} fields={[EMAIL, password("current-password")]} submit="Sign in" />
      {env.googleAuth && <form action={signInWithGoogle}><button className="field font-semibold">Continue with Google</button></form>}
      <p className="flex justify-between text-sm font-medium underline"><Link href="/signup">Create account</Link><Link href="/forgot-password">Forgot password?</Link></p>
    </>
  );
}
