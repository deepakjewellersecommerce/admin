"use client";

import * as React from "react";
import z from "zod";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import FormInput from "@/components/form/FormInput";
import { useForm } from "react-hook-form";
import { ArrowLeft, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import FormProvider from "@/components/form/FormProvider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  unwrapAuthPayload,
  useAuthLogin,
  useVerifyLoginTotp,
} from "@/lib/react-query/auth-query";

interface Props extends React.HTMLAttributes<HTMLDivElement> {}

const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

type FormValues = z.infer<typeof signUpSchema>;

export function UserLoginForm({ className, ...props }: Props) {
  const form = useForm<FormValues>({
    resolver: zodResolver(signUpSchema),
  });

  const { mutate, isPending } = useAuthLogin();
  const verifyTotp = useVerifyLoginTotp();
  const [step, setStep] = React.useState<"password" | "totp">("password");
  const [mfaToken, setMfaToken] = React.useState("");
  const [code, setCode] = React.useState("");

  const onSubmit = (values: FormValues) => {
    mutate(values, {
      onSuccess: (data) => {
        const payload: any = unwrapAuthPayload(data);
        if (payload?.mfaRequired) {
          setMfaToken(payload.mfaToken ?? payload.token ?? "");
          setCode("");
          setStep("totp");
        }
      },
    });
  };

  const onVerify = (event: React.FormEvent) => {
    event.preventDefault();
    if (!code.trim() || !mfaToken) return;
    verifyTotp.mutate({ mfaToken, code: code.trim() });
  };

  if (step === "totp") {
    return (
      <div className={cn("grid w-full gap-6", className)} {...props}>
        <div className="space-y-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-900 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="text-3xl font-bold">Two-factor verification</h2>
          <p className="text-sm text-muted-foreground">
            Enter the 6-digit code from your authenticator app, or one of your
            recovery codes.
          </p>
        </div>

        <form onSubmit={onVerify} className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="totp-code">Authentication code</Label>
            <Input
              id="totp-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456 or recovery code"
              autoFocus
              disabled={verifyTotp.isPending}
            />
          </div>

          <Button type="submit" disabled={verifyTotp.isPending || !code.trim()}>
            {verifyTotp.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <KeyRound className="mr-2 h-4 w-4" />
            )}
            Verify and sign in
          </Button>

          <Button
            type="button"
            variant="ghost"
            disabled={verifyTotp.isPending}
            onClick={() => {
              setStep("password");
              setCode("");
              setMfaToken("");
            }}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to password
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className={cn("grid w-full gap-6", className)} {...props}>
      <h2 className="text-3xl  font-bold">Log in for an Account</h2>
      <FormProvider methods={form} onSubmit={form.handleSubmit(onSubmit)}>
        <div className="grid gap-4">
          <div className="space-y-3 gap-1">
            <FormInput
              control={form.control}
              name="email"
              id="email"
              label="Email"
              placeholder="name@example.com"
              type="email"
              autoCapitalize="none"
              autoCorrect="off"
              disabled={isPending}
            />
            <FormInput
              control={form.control}
              name="password"
              id="password"
              label="Password"
              placeholder="********"
              type="password"
              disabled={isPending}
            />
          </div>
          <Button disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Sign In with Email
          </Button>
        </div>
      </FormProvider>
    </div>
  );
}
