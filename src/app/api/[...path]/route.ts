import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const PRODUCTION = process.env.NODE_ENV === "production";

const SESSION = PRODUCTION ? "__Host-session" : "session";
const SESSION_OPTIONS = {
  httpOnly: true,
  secure: PRODUCTION,
  sameSite: "strict",
  path: "/",
  maxAge: 60 * 60 * 24 * 7, // The API ends logins after 7 days too.
} as const;

const PUBLIC_PATHS = ["login", "signup"];

const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Passes a request to the API. The login token stays in a cookie that page code cannot read. */
async function forward(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const sentFrom = request.headers.get("sec-fetch-site") ?? "same-origin";
  if (sentFrom !== "same-origin") {
    return reply({ message: "Requests from other sites are refused." }, 403);
  }

  const path = (await params).path.map(encodeURIComponent).join("/");
  const store = await cookies();
  const token = store.get(SESSION)?.value;
  const isPublic = PUBLIC_PATHS.includes(path);
  if (!token && !isPublic) {
    return reply({ message: "Unauthenticated." }, 401);
  }

  const headers = new Headers({ Accept: "application/json" });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  if (token && !isPublic) headers.set("Authorization", `Bearer ${token}`);

  // Lets the API limit wrong passwords per visitor. Vercel sets the address, so visitors cannot fake it.
  const visitor = request.headers.get("x-forwarded-for");
  if (visitor && process.env.WEBSITE_SECRET) {
    headers.set("X-Visitor-Ip", visitor);
    headers.set("X-Website-Secret", process.env.WEBSITE_SECRET);
  }

  let status = 502;
  let body: Record<string, unknown> = {
    message: "Easy Trip is not responding. Please try again.",
  };
  try {
    const response = await fetch(
      `${API_URL}/${path}${request.nextUrl.search}`,
      {
        method: request.method,
        headers,
        body: (await request.text()) || undefined,
        cache: "no-store",
      },
    );
    body = await response.json();
    status = response.status;
  } catch (error) {
    console.error(`${request.method} /${path} failed`, error);
  }

  if (path === "login" && status === 200) {
    const { accessToken, ...rest } = body;
    store.set(SESSION, String(accessToken), SESSION_OPTIONS);
    return reply(rest);
  }
  if (path === "logout") {
    store.set(SESSION, "", { ...SESSION_OPTIONS, maxAge: 0 });
    return reply({ message: "Logged out successfully" });
  }
  if (status === 401) {
    store.set(SESSION, "", { ...SESSION_OPTIONS, maxAge: 0 });
  }
  return reply(body, status);
}

export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };
