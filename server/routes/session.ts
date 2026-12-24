import type { Context, MiddlewareHandler } from "hono";
import { Hono } from "hono";
import { deleteCookie, getSignedCookie, setSignedCookie } from "hono/cookie";
import { loginInput } from "../../shared/library.ts";
import { NotLoggedIn } from "../errors.ts";
import { isSessionCurrent, type Login, newSession, SESSION_DAYS } from "../login.ts";

export async function isLoggedIn(c: Context, login: Login): Promise<boolean> {
  const session = await getSignedCookie(c, login.signingKey, login.cookieName);
  return typeof session === "string" && isSessionCurrent(session);
}

/** Refuses the request unless it comes from someone who logged in. */
export function requireLogin(login: Login): MiddlewareHandler {
  return async (c, next) => {
    if (!(await isLoggedIn(c, login))) throw new NotLoggedIn("Log in to change things.");
    await next();
  };
}

export function loginRoute(login: Login): Hono {
  const route = new Hono();
  route.post("/", async (c) => {
    login.check(loginInput.parse(await c.req.json()).password);
    const https = c.req.header("x-forwarded-proto") === "https" || c.req.url.startsWith("https:");
    await setSignedCookie(c, login.cookieName, newSession(), login.signingKey, {
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
      secure: https,
      maxAge: SESSION_DAYS * 24 * 60 * 60,
    });
    return c.body(null, 204);
  });
  return route;
}

export function logoutRoute(login: Login): Hono {
  const route = new Hono();
  route.post("/", (c) => {
    deleteCookie(c, login.cookieName, { path: "/" });
    return c.body(null, 204);
  });
  return route;
}
