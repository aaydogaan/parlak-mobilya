import { createMiddleware } from "@tanstack/react-start";
import { isProduction } from "../../db.ts";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  verifyAdminSession,
  type AdminUserRecord,
  type AdminSessionRecord,
} from "./session.ts";
import { logAuditEvent } from "./audit.ts";

export class CrossSiteRequestError extends Error {
  readonly status = 403;
  constructor(message = "Forbidden: cross-site request blocked") {
    super(message);
    this.name = "CrossSiteRequestError";
  }
}

export function assertSameSiteRequest(req?: Request | null): void {
  if (!req) return;
  const h = req.headers;
  const site = h.get("sec-fetch-site");
  if (!site || site === "same-origin" || site === "none") return;
  const dest = h.get("sec-fetch-dest");
  const isTopLevelGet =
    h.get("sec-fetch-mode") === "navigate" &&
    req.method === "GET" &&
    dest !== "object" &&
    dest !== "embed";
  if (isTopLevelGet) return;
  throw new CrossSiteRequestError();
}

export class AdminUnauthorizedError extends Error {
  readonly status = 401;
  constructor(message = "Yetkisiz Erişim: Lütfen yönetici girişi yapın.") {
    super(message);
    this.name = "AdminUnauthorizedError";
  }
}

export class AdminForbiddenError extends Error {
  readonly status = 403;
  constructor(message = "Erişim Reddedildi: Bu işlem için yönetici yetkisi gereklidir.") {
    super(message);
    this.name = "AdminForbiddenError";
  }
}

const ALLOWED_ORIGINS = new Set([
  "https://parlakmobilyadekorasyon.com",
  "https://www.parlakmobilyadekorasyon.com",
  "https://admin.parlakmobilyadekorasyon.com",
  "http://localhost:8080",
  "http://127.0.0.1:8080",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

/**
 * Strict CSRF and Origin validator for all state-changing admin requests.
 */
export function validateCsrfOrigin(req?: Request | null): void {
  // 1. Fetch metadata check
  assertSameSiteRequest(req);

  if (!req) return;
  const origin = req.headers.get("origin");
  if (!origin) return; // Non-browser / curl or same-origin direct request without origin

  const originClean = origin.trim().toLowerCase();
  if (!ALLOWED_ORIGINS.has(originClean)) {
    // Reject explicit "null" origin (e.g. sandboxed iframes / data: URLs) and malformed origins
    let url: URL;
    try {
      url = new URL(originClean);
    } catch {
      console.warn("[security CSRF] Blocked malformed origin:", originClean);
      throw new CrossSiteRequestError();
    }

    const hostname = url.hostname;
    const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
    const isDomain =
      hostname === "parlakmobilyadekorasyon.com" ||
      hostname.endsWith(".parlakmobilyadekorasyon.com");

    if (!isLocal && !isDomain) {
      console.warn("[security CSRF] Blocked request from disallowed origin:", originClean);
      throw new CrossSiteRequestError();
    }
  }
}

/**
 * Extracts and verifies the current admin session from incoming cookies.
 * Default behavior: DENY. Returns null if unauthenticated.
 */
export async function getAuthenticatedAdmin(
  req?: Request | null,
): Promise<{ user: AdminUserRecord; session: AdminSessionRecord } | null> {
  const { getServerCookie } = await import("./cookies");
  const token =
    getServerCookie("__Host-admin_session") ||
    getServerCookie("admin_session") ||
    (req ? req.headers.get("cookie")?.match(/(?:^|;\s*)(?:__Host-admin_session|admin_session)=([^;]+)/)?.[1] : null);

  if (!token) {
    return null;
  }

  const result = await verifyAdminSession(token);
  return result;
}

/**
 * Require valid admin authentication or throw AdminUnauthorizedError.
 */
export async function requireAdmin(
  req?: Request | null,
): Promise<{ user: AdminUserRecord; session: AdminSessionRecord }> {
  const auth = await getAuthenticatedAdmin(req);
  if (!auth) {
    throw new AdminUnauthorizedError();
  }
  return auth;
}

/**
 * Sets the hardened HTTP-only admin session cookie.
 */
export async function setAdminSessionCookie(rawToken: string): Promise<void> {
  const { setServerCookie } = await import("./cookies");
  // Use __Host- prefix in production HTTPS
  setServerCookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  // If in dev and not __Host-, ensure standard cookie is set
  if (!isProduction && SESSION_COOKIE_NAME !== "admin_session") {
    setServerCookie("admin_session", rawToken, {
      httpOnly: true,
      secure: false,
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
  }
}

/**
 * Clear the admin session cookie on logout or invalidation.
 */
export async function clearAdminSessionCookie(): Promise<void> {
  const { deleteServerCookie } = await import("./cookies");
  deleteServerCookie(SESSION_COOKIE_NAME, {
    path: "/",
  });
  deleteServerCookie("__Host-admin_session", {
    path: "/",
  });
  deleteServerCookie("admin_session", {
    path: "/",
  });
}

/**
 * Enterprise Admin Authentication & Authorization Middleware for TanStack Start server functions.
 * Protects every administrative mutation, upload, deletion, and query.
 *
 * Flow:
 * Request -> CSRF & Origin Validation -> Session Verification -> Role Check -> Pass Context
 * Default: DENY
 */
export const adminAuthMiddleware = createMiddleware({ type: "function" })
  .server(async ({ next }) => {
    const { getServerRequest } = await import("./cookies");
    const req = getServerRequest();

    // 1. Strict CSRF & Fetch-Metadata verification
    validateCsrfOrigin(req);

    // 2. Cryptographic session resolution (Server/DB only)
    const auth = await getAuthenticatedAdmin(req);
    if (!auth) {
      await logAuditEvent({
        action: "UNAUTHORIZED_ACCESS_ATTEMPT",
        status: "BLOCKED",
        req,
      });
      throw new AdminUnauthorizedError("Yetkisiz işlem: Oturumunuz geçersiz veya süresi dolmuş.");
    }

    // 3. Authorization Role Check (Default DENY)
    if (auth.user.role !== "admin") {
      await logAuditEvent({
        userId: auth.user.id,
        action: "UNAUTHORIZED_ACCESS_ATTEMPT",
        status: "BLOCKED",
        details: { reason: "Non-admin role", role: auth.user.role },
        req,
      });
      throw new AdminForbiddenError("Bu işlem için yönetici yetkisi bulunmuyor.");
    }

    // 4. Pass verified admin user and session ID to handler context
    return next({
      context: {
        adminUser: auth.user,
        adminSession: auth.session,
      },
    });
  });
