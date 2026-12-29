import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { adminAuth } from "../lib/firebaseAdmin.js";
import { z } from "zod";
import { usersSchema } from "@repo/db/schema";
import { db } from "../lib/db.js";
import { eq } from "drizzle-orm";

const registerUserSchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export const userRoute = new Hono()
  .post("", zValidator("json", registerUserSchema), async (c) => {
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

    const { name } = c.req.valid("json");

    try {
      const [user] = await db
        .insert(usersSchema)
        .values({
          firebaseUid: decodedToken.uid,
          name,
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
        return c.json({ message: "Failed to retrieve existing user" }, 500);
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
    } catch (error) {
      console.error("ユーザー登録エラー:", error);

      return c.json({ message: "Failed to register user" }, 500);
    }
  })

  .get("/me", async (c) => {
    // Authorizationヘッダーを取得
    const authorization = c.req.header("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      console.error("Authorizationヘッダーが不正です");

      return c.json({ message: "Unauthorized" }, 401);
    }

    //  FirebaseのIDトークンを取得
    const idToken = authorization.replace("Bearer ", "");

    // Firebase IDトークンを検証
    let decodedToken;

    try {
      decodedToken = await adminAuth.verifyIdToken(idToken);
    } catch (error) {
      console.error("IDトークン検証エラー:", error);

      return c.json({ message: "Unauthorized" }, 401);
    }

    // Firebase UIDをもとにDBからユーザーを取得
    try {
      const [user] = await db
        .select()
        .from(usersSchema)
        .where(eq(usersSchema.firebaseUid, decodedToken.uid))
        .limit(1);

      if (!user) {
        return c.json(
          {
            message: "User Not found",
          },
          404,
        );
      }

      // ユーザー情報を返す
      return c.json(
        {
          id: user.id,
          firebaseUid: user.firebaseUid,
          name: user.name,
          email: user.email,
        },
        200,
      );
    } catch (error) {
      console.error("ユーザー取得エラー:", error);
      return c.json({ message: "Failed to fetch user" }, 500);
    }
  });
