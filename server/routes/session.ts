import type { Context, MiddlewareHandler } from "hono";
import { Hono } from "hono";
import { deleteCookie, getSignedCookie, setSignedCookie } from "hono/cookie";
import { firstPasswordInput, loginInput, passwordChangeInput } from "../../shared/password.ts";
import { NotLoggedIn } from "../errors.ts";
import { isSessionCurrent, type Login, newSession, SESSION_DAYS } from "../login.ts";

export async function isLoggedIn(c: Context, login: Login): Promise<boolean> {
  const session = await getSignedCookie(c, login.signingKey(), login.cookieName);
  return typeof session === "string" && isSessionCurrent(session);
}

/** Refuses the request unless it comes from someone who logged in. */
export function requireLogin(login: Login): MiddlewareHandler {
  return async (c, next) => {
    if (!(await isLoggedIn(c, login))) throw new NotLoggedIn("Log in to change things.");
    await next();
  };
}

/** Logs this browser in. */
async function startSession(c: Context, login: Login): Promise<Response> {
  const https = c.req.header("x-forwarded-proto") === "https" || c.req.url.startsWith("https:");
  await setSignedCookie(c, login.cookieName, newSession(), login.signingKey(), {
    path: "/",
    httpOnly: true,
    sameSite: "Lax",
    secure: https,
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return c.body(null, 204);
}

export function loginRoute(login: Login): Hono {
  const route = new Hono();
  route.post("/", async (c) => {
    login.check(loginInput.parse(await c.req.json()).password);
    return startSession(c, login);
  });
  return route;
}

/** Sets the first password. Whoever does it proves with the code that they can read the log. */
export function firstPasswordRoute(login: Login): Hono {
  const route = new Hono();
  route.post("/", async (c) => {
    const { code, password } = firstPasswordInput.parse(await c.req.json());
    login.setFirst(code, password);
    return startSession(c, login);
  });
  return route;
}

/** Changes the password. That ends every session, so this browser gets a new one. */
export function passwordRoute(login: Login): Hono {
  const route = new Hono();
  route.put("/", async (c) => {
    const { current, password } = passwordChangeInput.parse(await c.req.json());
    login.change(current, password);
    return startSession(c, login);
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
