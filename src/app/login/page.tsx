import { AuthForm } from "@/components/AuthForm";
import { login } from "@/app/actions/auth";

export const metadata = { title: "Sign in — Personal Finance Dashboard" };

export default function LoginPage() {
  return <AuthForm mode="login" action={login} />;
}
