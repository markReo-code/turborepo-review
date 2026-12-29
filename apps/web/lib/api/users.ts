import type { User } from "firebase/auth";
import { client } from "./client";
// import type { InferResponseType } from "hono";
// import { client } from "./client";

export type AppUser = {
  id: string;
  firebaseUid: string;
  name: string;
  email: string;
};

// ユーザー登録
export async function registerUser(user: User, name: string): Promise<AppUser> {
  // FirebaseのIDトークンを取得する
  const idToken = await user.getIdToken();

  // DBにユーザー情報を登録する
  const response = await fetch("http://localhost:8080/users", {
    method: "POST",
    headers: {
      "Content-type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      name,
    }),
  });

  if (!response.ok) {
    throw new Error("ユーザー情報の登録に失敗しました。");
  }

  return response.json();
}

// ユーザーを取得する
export async function getCurrentUser(user: User): Promise<AppUser | null> {
  // Firebaseのidトークンを取得する
  const idToken = await user.getIdToken();

  // DBからユーザー情報を取得する Hono RPCを使わないバージョン
  // const response = await fetch("http://localhost:8080/users/me", {
  //   method: "GET",
  //   headers: {
  //     Authorization: `Bearer ${idToken}`,
  //   },
  // });

  // DBからユーザー情報を取得する
  const response = await client.users.me.$get(
    {},
    {
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    },
  );

  // DBにユーザーが存在しない場合
  if (response.status === 404) {
    return null;
  }

  // ユーザー情報の取得に失敗した場合
  if (!response.ok) {
    throw new Error("ユーザー情報の取得に失敗しました。");
  }

  // ユーザー情報を返す
  return response.json();
}
