import { Hono } from "hono";
//　ここ
import { sql } from "drizzle-orm";
import { db } from "./lib/db.js";
import { userRoute } from "./routes/users.js";
import { corsMiddleware } from "./middleware/cors.js";

export const app = new Hono()
  .use("*", corsMiddleware)

  .get("/", (c) => {
    return c.text("Hello Hono!");
  })
  .get("/health", (c) => {
    return c.json({ status: "ok" });
  })
  .get("/health/db", async (c) => {
    try {
      //　ここ
      await db.execute(sql`SELECT 1`);

      return c.json({
        status: "ok",
        database: "connected",
      });
    } catch (error) {
      console.error(error);

      return c.json(
        {
          status: "error",
          database: "disconnected",
        },
        503,
      );
    }
  })

  .route("/users", userRoute);

export type AppType = typeof app;
