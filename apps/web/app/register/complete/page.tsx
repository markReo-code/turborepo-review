"use client";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { AuthContext } from "@/features/auth/AuthProvider";
import { registerUser } from "@/lib/api/users";
import { updateUserProfile } from "@/lib/firebase/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useContext, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

const completeRegistrationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: "ユーザー名を入力してください。" })
    .max(255, { message: "ユーザー名は255文字以内で入力してください。" }),
});

type CompleteRegistrationFormValues = z.infer<
  typeof completeRegistrationSchema
>;

const CompleteRegistrationPage = () => {
  const router = useRouter();
  const [error, setError] = useState("");
  // AuthProviderから認証状態を取得する
  const authState = useContext(AuthContext);

  const form = useForm<CompleteRegistrationFormValues>({
    resolver: zodResolver(completeRegistrationSchema),
    defaultValues: {
      name: "",
    },
  });

  const isSubmitting = form.formState.isSubmitting;

  const onSubmit = async (values: CompleteRegistrationFormValues) => {
    // Firebase認証済み・DB未登録の場合のみ処理を実行する
    if (authState?.status !== "registrationRequired") {
      return;
    }

    const { firebaseUser } = authState;
    const { name } = values;

    try {
      // Firebaseのプロフィールを更新する
      await updateUserProfile(firebaseUser, name);

      // DBにユーザーを登録し、登録済みユーザー情報を取得する
      const user = await registerUser(firebaseUser, name);

      // AuthProviderの認証状態を更新する
      authState.applyRegisteredUser(firebaseUser, user);

      router.replace("/");
    } catch (error) {
      setError(
        "会員登録を完了できませんでした。時間をおいて、もう一度お試しください。",
      );
    }
  };

  return (
    <div className="w-full h-[calc(100vh-var(--header-height))] py-16 text-[var(--color-base)]">
      <div className="w-full max-w-[490px] mx-auto px-6">
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <div className="text-center mb-6">
            <h1 className="text-[clamp(22px,20.592px+.376vw,26px)] mb-6 font-bold">
              会員登録を完了する
            </h1>
            <p className="text-[clamp(14px,13.296px+.188vw,16px)] leading-[1.7]">
              会員登録がまだ完了していません。
              以下の情報を確認し、登録を完了してください。
            </p>
          </div>

          <FieldGroup>
            {/* メールアドレス（確認用） */}
            <dl className="flex flex-col gap-2">
              <dt className="text-sm font-medium leading-snug">
                メールアドレス
              </dt>
              <dd className="text-sm text-muted-foreground wrap-anywhere">
                {authState?.firebaseUser?.email}
              </dd>
            </dl>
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

          <Button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center justify-center w-full h-auto text-lg leading-none py-4 px-2 mt-6"
          >
            {isSubmitting ? (
              <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              "会員登録を完了する"
            )}
          </Button>

          <span className="block w-full text-base text-center mt-[18px]">
            <Link
              href="/xxxxxx"
              className="pl-[8px] text-[#777777] underline underline-offset-2"
            >
              別のアカウントでログインする
            </Link>
          </span>
        </form>
      </div>
    </div>
  );
};

export default CompleteRegistrationPage;
