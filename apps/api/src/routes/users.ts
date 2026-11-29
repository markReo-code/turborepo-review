import { Hono } from "hono";
import { adminAuth } from "../lib/firebaseAdmin.js";
import { email, z } from "zod";
import { usersSchema } from "@repo/db/schema";
import { db } from "../lib/db.js";
import { eq } from "drizzle-orm";

const syncUserSchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export const userRoute = new Hono().post("", async (c) => {
  // Firebase ID token 検証
  const authorization = c.req.header("Authorization");

  // ID トークンを検証する。失敗なら 401
  if (!authorization?.startsWith("Bearer ")) {
    console.error("Authorizationヘッダーが不正です");

    return c.json({ message: "Unauthorized" }, 401);
  }

  const idToken = authorization.replace("Bearer ", "");

  let decodedToken;

  try {
    decodedToken = await adminAuth.verifyIdToken(idToken);
  } catch (error) {
    console.error("IDトークン検証エラー:", error);

    return c.json({ message: "Unauthorized" }, 401);
  }

  if (!decodedToken.email) {
    return c.json({ message: "Email is required" }, 400);
  }

  // クライアントから送られてきたHTTPリクエストのボディをJSONとして読み取り、body に格納する。
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ message: "Invalid request body" }, 400);
  }

  // 取得したリクエストボディが、Zodで定義したスキーマの条件を満たしているか検証する。
  const parsedBody = syncUserSchema.safeParse(body);

  if (!parsedBody.success) {
    return c.json({ message: "Invalid request body" }, 400);
  }

  const [user] = await db
    .insert(usersSchema)
    .values({
      firebaseUid: decodedToken.uid,
      name: parsedBody.data.name,
      email: decodedToken.email,
    })
    .onConflictDoNothing({
      target: usersSchema.firebaseUid,
    })
    .returning();

  // 新規登録に成功した場合
  if (user) {
    return c.json(
      {
        id: user.id,
        firebaseUid: user.firebaseUid,
        name: user.name,
        email: user.email,
      },
      201,
    );
  }

  // 既に登録されている場合、既存ユーザーを取得する
  const [existingUser] = await db
    .select()
    .from(usersSchema)
    .where(eq(usersSchema.firebaseUid, decodedToken.uid))
    .limit(1);

  // 既存ユーザーを取得できなかった場合
  if (!existingUser) {
    return c.json({ message: "Failed to sync user" }, 500);
  }

  // 既存ユーザーを正常なレスポンスとして返す
  return c.json(
    {
      id: existingUser.id,
      firebaseUid: existingUser.firebaseUid,
      name: existingUser.name,
      email: existingUser.email,
    },
    200,
  );
});

// if (!user) {
//     return c.json({ message: "User already exists" }, 409);
//   }

//   return c.json({
//     id: user.id,
//     firebaseUid: user.firebaseUid,
//     name: user.name,
//     email: user.email,
//   });
