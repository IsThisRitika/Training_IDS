import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Shield } from "lucide-react";

import { loginSchema } from "../lib/schema";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "./ui/card";

function Login({ onLogin, onShowRegister, error, loading }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-5">
      <Card className="w-full max-w-md border-slate-800 bg-slate-900 text-slate-100">
        <CardHeader className="space-y-2 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-2.5 text-sky-400">
            <Shield size={22} />
            <span className="font-mono text-xs uppercase tracking-wider text-slate-400">
              Intrusion Detection System
            </span>
          </div>

          <CardTitle className="text-xl font-semibold text-slate-100">
            SentinelIDS Console
          </CardTitle>

          <CardDescription className="text-sm text-slate-400">
            Sign in with your analyst or administrator credentials.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-5">
          <form onSubmit={handleSubmit(onLogin)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-medium text-slate-300">
                Email Address
              </Label>

              <Input
                id="email"
                type="email"
                placeholder="analyst@sentinelids.local"
                {...register("email")}
                className="border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500"
              />

              {errors.email && (
                <p className="text-xs text-red-400">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs font-medium text-slate-300">
                Password
              </Label>

              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                {...register("password")}
                className="border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500"
              />

              {errors.password && (
                <p className="text-xs text-red-400">{errors.password.message}</p>
              )}
            </div>

            {error && (
              <div className="rounded border border-red-800/70 bg-red-950/50 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-sky-600 font-medium text-white hover:bg-sky-500"
            >
              {loading ? "Authenticating..." : "Sign In"}
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-400">
            New SOC analyst?{" "}
            <button
              type="button"
              onClick={onShowRegister}
              className="font-medium text-sky-400 hover:underline"
            >
              Create analyst account
            </button>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default Login;
