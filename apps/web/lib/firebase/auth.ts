import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { auth } from "./client";

// 新規登録
export async function signUpWithEmail(email: string, password: string) {
  const userCredential = await createUserWithEmailAndPassword(
    auth,
    email,
    password,
  );

  return userCredential;
}

// プロフィール更新（名前）
export function updateUserProfile(user: User, name: string) {
  return updateProfile(user, {
    displayName: name.trim(),
  });
}

// メール認証
export function loginWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

// ログアウト
export function logout() {
  return signOut(auth);
}
