"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { signUpWithEmail, updateUserProfile } from "@/lib/firebase/auth";
import { FirebaseError } from "firebase/app";
import { type User } from "firebase/auth";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { registerUser } from "@/lib/api/users";

const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: "ユーザー名を入力してください。" })
    .max(255, { message: "ユーザー名は255文字以内で入力してください。" }),
  email: z.email({ message: "適切なメールアドレスを入力してください。" }),
  password: z
    .string()
    .min(6, { message: "6文字以上で入力してください。" })
    .max(128, { message: "パスワードは128文字以内で入力してください。" }),
});

type SignupFormValues = z.infer<typeof signupSchema>;

type PendingRegistration = {
  user: User;
  name: string;
};

const RegisterPage = () => {
  const router = useRouter();
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  // PendingRegistration → Firebaseアカウント作成後のユーザー情報を保持している状態,
  // null → 	Firebaseアカウントがまだ作成されていない（初期状態）
  const [pendingRegistration, setPendingRegistration] =
    useState<PendingRegistration | null>(null);

  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const isSubmitting = form.formState.isSubmitting;

  // アカウントを作成済み、または送信中は入力内容の変更を制限する
  const isReadOnly = isSubmitting || pendingRegistration !== null;

  const onSubmit = async (values: SignupFormValues) => {
    // 前回のエラーメッセージをクリアする
    setError("");
    // 前回の登録処理で作成済みのユーザー情報を取得する
    let registration = pendingRegistration;

    try {
      // アカウントが未作成の場合のみFirebaseに登録する
      if (!registration) {
        const userCredential = await signUpWithEmail(
          values.email,
          values.password,
        );

        // アカウント作成直後のユーザー情報を保持する
        registration = {
          user: userCredential.user,
          name: values.name,
        };

        // 後続処理が失敗した場合に再試行できるようstateに保存する
        setPendingRegistration(registration);
      }

      // 初回登録・再試行で共通して使用するユーザー情報
      const { user, name } = registration;

      // Firebaseのプロフィール情報を更新する
      await updateUserProfile(user, name);

      await registerUser(user, name);

      return router.push("/");
    } catch (error) {
      // アカウント作成後の失敗は、後続処理の再試行を促す
      if (registration) {
        setError(
          "登録を完了できませんでした。時間をおいて、もう一度お試しください。",
        );
        return;
      }

      if (error instanceof FirebaseError) {
        switch (error.code) {
          case "auth/email-already-in-use":
            setError(
              "このメールアドレスは既に使用されています。ログインしてください。",
            );
            return;

          case "auth/invalid-email":
            setError("メールアドレスの形式が正しくありません。");
            return;

          case "auth/weak-password":
            setError("パスワードは6文字以上で入力してください。");
            return;
          case "auth/network-request-failed":
            setError(
              "ネットワークエラーが発生しました。通信環境を確認してください。",
            );
            return;
          default:
            setError(
              "新規登録に失敗しました。時間をおいて再度お試しください。",
            );
            return;
        }
      }

      setError(
        "アカウント登録に失敗しました。時間をおいて再度お試しください。",
      );
    }
  };

  return (
    <div className="w-full h-[calc(100vh-var(--header-height))] py-16 text-[var(--color-base)]">
      <div className="w-full max-w-[490px] mx-auto px-6">
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <div className="text-center mb-6">
            <h1 className="text-[clamp(22px,20.592px+.376vw,26px)] mb-6 font-bold">
              新規登録
            </h1>
            <p className="text-[clamp(14px,13.296px+.188vw,16px)] leading-[1.7]">
              以下の項目を入力してください
            </p>
          </div>

          <FieldGroup>
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>お名前</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    type="text"
                    readOnly={isReadOnly}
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
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>メールアドレス</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    type="email"
                    readOnly={isReadOnly}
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
                    readOnly={isReadOnly}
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

          {error && (
            <p
              role="alert"
              className="mt-4 text-sm leading-[1.5] text-destructive"
            >
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center justify-center w-full h-auto text-lg leading-none py-4 px-2 mt-6"
          >
            {isSubmitting ? (
              <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
            ) : pendingRegistration ? (
              "もう一度試す"
            ) : (
              "アカウントを作成する"
            )}
          </Button>

          <span className="block w-full text-base text-center mt-[18px]">
            既にアカウントをお持ちですか？
            <Link
              href="/login"
              className="pl-[8px] text-[#777777] underline underline-offset-2"
            >
              ログイン
            </Link>
          </span>
        </form>
      </div>
    </div>
  );
};

export default RegisterPage;
