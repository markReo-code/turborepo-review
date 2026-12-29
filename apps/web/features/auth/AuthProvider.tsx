"use client";

import { type AppUser, getCurrentUser } from "@/lib/api/users";
import { auth } from "@/lib/firebase/client";
import { onAuthStateChanged, User } from "firebase/auth";

import React, { createContext, useEffect, useState } from "react";

type AuthState =
  | {
      status: "loading";
      firebaseUser: User | null;
      user: null;
    }
  | {
      status: "unauthenticated";
      firebaseUser: null;
      user: null;
    }
  | {
      status: "registrationRequired";
      firebaseUser: User;
      user: null;
    }
  | {
      status: "authenticated";
      firebaseUser: User;
      user: AppUser;
    }
  | {
      status: "error";
      firebaseUser: User;
      user: null;
    };

type AuthContextValue = AuthState & {
  applyRegisteredUser: (firebaseUser: User, user: AppUser) => void;
};

type AuthProviderProps = {
  children: React.ReactNode;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

const AuthProvider = ({ children }: AuthProviderProps) => {
  //  認証状態の保持
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    firebaseUser: null,
    status: "loading",
  });

  // 登録済みユーザーを反映させる関数
  const applyRegisteredUser = (firebaseUser: User, user: AppUser) => {
    // 現在ログインしているユーザーと一致するか確認
    if (auth.currentUser?.uid !== firebaseUser.uid) return;

    // DBのユーザーとFirebaseのユーザーが一致するか確認
    if (firebaseUser.uid !== user.firebaseUid) return;

    // 認証状態を更新する
    setAuthState({
      status: "authenticated",
      firebaseUser,
      user,
    });
  };

  // 動作検証用
  useEffect(() => {
    console.log("認証状態:", authState);
  }, [authState]);

  useEffect(() => {
    // 最新の認証状態に対する処理結果だけを反映するための番号（古い通信結果による認証状態の上書きを防ぐ）
    let authVersion = 0;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      // 認証状態が変化するたびに世代番号を更新する
      const version = ++authVersion;

      if (!firebaseUser) {
        setAuthState({
          user: null,
          firebaseUser: null,
          status: "unauthenticated",
        });
        return;
      }

      setAuthState({
        user: null,
        firebaseUser,
        status: "loading",
      });

      try {
        const user = await getCurrentUser(firebaseUser);

        // 取得中に認証状態が変わっていた場合は結果を破棄する
        if (version !== authVersion) return;

        // Firebase認証済み・DB未登録の場合
        if (!user) {
          setAuthState({
            user: null,
            firebaseUser,
            status: "registrationRequired",
          });
          return;
        }

        setAuthState({
          user,
          firebaseUser,
          status: "authenticated",
        });
      } catch (error) {
        // ★ 古い処理のエラーを無視する
        if (version !== authVersion) return;

        console.error("ユーザー情報の取得エラー:", error);

        setAuthState({
          user: null,
          firebaseUser,
          status: "error",
        });
      }
    });

    return () => {
      // 監視解除後に返ってくる通信結果を無効化する
      authVersion++;

      unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ ...authState, applyRegisteredUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
