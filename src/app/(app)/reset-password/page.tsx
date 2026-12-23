import { AuthForm } from "@/components/AuthForm";
import { password } from "@/lib/fields";
import { updatePassword } from "@/app/(auth)/actions";

export const metadata = { title: "New password" };

export default function ResetPassword() {
  return (
    <div className="solid flex max-w-sm flex-col gap-4 p-5">
      <h1 className="text-xl font-semibold">Set a new password</h1>
      <AuthForm action={updatePassword} fields={[password("new-password")]} submit="Update password" />
    </div>
  );
}
