"use client";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { loginWithEmail, logout } from "@/lib/firebase/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import React, { useContext, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { CircleAlert, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { AuthContext } from "@/features/auth/AuthProvider";

const loginSchema = z.object({
  email: z.email({ message: "適切なメールアドレスを入力してください。" }),
  password: z
    .string()
    .min(6, { message: "6文字以上で入力してください。" })
    .max(128, { message: "パスワードは128文字以内で入力してください。" }),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const LoginPage = () => {
  const router = useRouter();
  // AuthProviderから認証状態を取得する
  const status = useContext(AuthContext)?.status;
  const [error, setError] = useState("");

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  // 認証状態に応じて適切なページへ遷移する
  useEffect(() => {
    // Firebase認証済み・DB🐏�録済
    if (status === "authenticated") {
      router.replace("/");
      return;
    }

    // Firebase認証済み・DB未登録済み
    if (status === "registrationRequired") {
      router.replace("/register/complete");
      return;
    }
  }, [status, router]);

  const isSubmitting = form.formState.isSubmitting;

  // Firebaseでログインする
  const onSubmit = async (values: LoginFormValues) => {
    setError("");

    try {
      await loginWithEmail(values.email, values.password);
    } catch (error) {
      setError("ログインに失敗しました。");
      return;
    }
  };

  return (
    <div className="w-full h-[calc(100vh-var(--header-height))] py-16 text-[var(--color-base)]">
      <div className="w-full max-w-[490px] mx-auto px-6">
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <div className="text-center mb-6">
            <h1 className="text-[clamp(22px,20.592px+.376vw,26px)] mb-6 font-bold">
              ログイン
            </h1>
            <p className="text-[clamp(14px,13.296px+.188vw,16px)] leading-[1.7]">
              メールアドレスとパスワードを入力してください
            </p>
          </div>

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 mb-5 text-sm text-red-600"
            >
              <CircleAlert
                className="mt-0.5 size-5 shrink-0"
                aria-hidden="true"
              />
              <p className="leading-relaxed">{error}</p>
            </div>
          ) : null}

          <FieldGroup>
            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>メールアドレス</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    type="email"
                    aria-invalid={fieldState.invalid}
                    className="min-h-12"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            ></Controller>

            <Controller
              name="password"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>パスワード</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    type="password"
                    aria-invalid={fieldState.invalid}
                    className="min-h-12"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            ></Controller>
          </FieldGroup>

          {/* {error && (
            <p
              role="alert"
              className="mt-4 text-sm leading-[1.5] text-destructive"
            >
              {error}
            </p>
          )} */}

          <Button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center justify-center w-full h-auto text-lg leading-none py-4 px-2 mt-6"
          >
            {isSubmitting ? (
              <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              "ログインする"
            )}
          </Button>

          <span className="block w-full text-base text-center mt-[18px]">
            新規会員登録
            <Link
              href="/register"
              className="pl-[8px] text-[#777777] underline underline-offset-2"
            >
              はじめてご利用の方はこちら
            </Link>
          </span>
        </form>
      </div>
    </div>
  );
};
export default LoginPage;
