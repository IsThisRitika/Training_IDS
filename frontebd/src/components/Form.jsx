import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck } from "lucide-react";

import { registrationSchema } from "../lib/schema";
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

function Form({ onRegister, onShowLogin, error, loading }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      house: "Blue Team",
    },
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-5">
      <Card className="w-full max-w-md border-slate-800 bg-slate-900 text-slate-100">
        <CardHeader className="space-y-2 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-2.5 text-sky-400">
            <ShieldCheck size={22} />
            <span className="font-mono text-xs uppercase tracking-wider text-slate-400">
              Analyst Provisioning
            </span>
          </div>

          <CardTitle className="text-xl font-semibold text-slate-100">
            Create SentinelIDS Account
          </CardTitle>

          <CardDescription className="text-sm text-slate-400">
            Register an operator profile for security monitoring and triage.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-5">
          <form onSubmit={handleSubmit(onRegister)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-xs font-medium text-slate-300">
                Full Name
              </Label>

              <Input
                id="name"
                placeholder="Analyst name"
                {...register("name")}
                className="border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500"
              />

              {errors.name && (
                <p className="text-xs text-red-400">{errors.name.message}</p>
              )}
            </div>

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
                placeholder="Minimum 8 characters"
                {...register("password")}
                className="border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500"
              />

              {errors.password && (
                <p className="text-xs text-red-400">{errors.password.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="house" className="text-xs font-medium text-slate-300">
                SOC Team Assignment
              </Label>

              <select
                id="house"
                {...register("house")}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
              >
                <option value="Blue Team">Blue Team (SOC Tier 1)</option>
                <option value="Incident Response">Incident Response</option>
                <option value="Threat Intel">Threat Intelligence</option>
                <option value="Red Team">Red Team / Purple Team</option>
              </select>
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
              {loading ? "Provisioning..." : "Create Analyst Account"}
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-400">
            Already have an account?{" "}
            <button
              type="button"
              onClick={onShowLogin}
              className="font-medium text-sky-400 hover:underline"
            >
              Sign in
            </button>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default Form;
