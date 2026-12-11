import crypto from "crypto";

export type UserRole = "customer" | "sales" | "technician" | "purchasing" | "supplier";

export interface SoftbridgeIdentity {
  globalCustomerId: string;
  email: string;
  fullName: string;
  role: UserRole;
  linkedApps: {
    spaark: boolean;
    lyfelynk: boolean;
    softbooks: boolean;
  };
  consentScopes: string[];
  issuedAt: string;
}

export interface AuthCodeRecord {
  code: string;
  clientId: string;
  redirectUri: string;
  codeChallenge?: string;
  scope: string;
  identity: SoftbridgeIdentity;
  expiresAt: number;
}

const DEMO_USERS: Record<UserRole, SoftbridgeIdentity> = {
  customer: {
    globalCustomerId: "sb_usr_01J9M4K8C2R7A1",
    email: "marcia.campbell@example.com",
    fullName: "Marcia Campbell",
    role: "customer",
    linkedApps: { spaark: true, lyfelynk: true, softbooks: false },
    consentScopes: ["openid", "profile", "email", "spaark:quotes", "lyfelynk:schedule"],
    issuedAt: new Date().toISOString(),
  },
  sales: {
    globalCustomerId: "sb_usr_01J9M4K8STAFF1",
    email: "advisor@spaarklights.com",
    fullName: "Devon Grant (Sales Advisor)",
    role: "sales",
    linkedApps: { spaark: true, lyfelynk: true, softbooks: true },
    consentScopes: ["openid", "profile", "email", "spaark:sales", "lyfelynk:provider"],
    issuedAt: new Date().toISOString(),
  },
  technician: {
    globalCustomerId: "sb_usr_01J9M4K8TECH01",
    email: "field.tech@spaarklights.com",
    fullName: "Andre Reid (Lead Electrician)",
    role: "technician",
    linkedApps: { spaark: true, lyfelynk: true, softbooks: false },
    consentScopes: ["openid", "profile", "email", "spaark:survey", "lyfelynk:schedule"],
    issuedAt: new Date().toISOString(),
  },
  purchasing: {
    globalCustomerId: "sb_usr_01J9M4K8PROC01",
    email: "procurement@spaarklights.com",
    fullName: "Monische Clacken (Purchasing)",
    role: "purchasing",
    linkedApps: { spaark: true, lyfelynk: true, softbooks: true },
    consentScopes: ["openid", "profile", "email", "spaark:purchasing", "softbooks:sync"],
    issuedAt: new Date().toISOString(),
  },
  supplier: {
    globalCustomerId: "sb_usr_01J9M4K8SUP001",
    email: "orders@solariscaribbean.com",
    fullName: "Solaris Caribbean Distributors",
    role: "supplier",
    linkedApps: { spaark: true, lyfelynk: false, softbooks: false },
    consentScopes: ["openid", "profile", "email", "spaark:supplier"],
    issuedAt: new Date().toISOString(),
  },
};

export const SSO_COOKIE_NAME = "sb_sso_session";

function getSigningSecret(): string {
  return process.env.SOFTBRIDGE_SSO_SECRET || "dev-only-softbridge-sso-signing-secret-change-in-prod";
}

export function getDemoIdentity(role: UserRole): SoftbridgeIdentity {
  return {
    ...DEMO_USERS[role],
    issuedAt: new Date().toISOString(),
  };
}

export function listDemoIdentities(): SoftbridgeIdentity[] {
  return Object.values(DEMO_USERS);
}

export function signSessionToken(identity: SoftbridgeIdentity): string {
  const payload = Buffer.from(JSON.stringify(identity), "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SoftbridgeIdentity | null {
  if (!token || !token.includes(".")) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SoftbridgeIdentity;
  } catch {
    return null;
  }
}

export function signWebhookPayload(body: string, secret?: string): string {
  const key = secret || process.env.LYFELYNK_WEBHOOK_SECRET || getSigningSecret();
  return crypto.createHmac("sha256", key).update(body).digest("hex");
}

export function verifyWebhookSignature(body: string, providedHex: string | null, secret?: string): boolean {
  if (!providedHex) return false;
  const expected = signWebhookPayload(body, secret);
  const a = Buffer.from(providedHex, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const authCodeMap = new Map<string, AuthCodeRecord>();

export function issueAuthorizationCode(params: {
  clientId: string;
  redirectUri: string;
  scope: string;
  codeChallenge?: string;
  identity: SoftbridgeIdentity;
}): string {
  const code = `sb_code_${crypto.randomBytes(18).toString("base64url")}`;
  authCodeMap.set(code, {
    code,
    clientId: params.clientId,
    redirectUri: params.redirectUri,
    scope: params.scope,
    codeChallenge: params.codeChallenge,
    identity: params.identity,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });
  return code;
}

export function exchangeAuthorizationCode(params: {
  code: string;
  clientId: string;
  redirectUri: string;
  codeVerifier?: string;
}): SoftbridgeIdentity | null {
  const record = authCodeMap.get(params.code);
  if (!record) return null;
  authCodeMap.delete(params.code);
  if (Date.now() > record.expiresAt) return null;
  if (record.clientId !== params.clientId || record.redirectUri !== params.redirectUri) {
    return null;
  }
  if (record.codeChallenge) {
    if (!params.codeVerifier) return null;
    const computed = crypto
      .createHash("sha256")
      .update(params.codeVerifier)
      .digest("base64url");
    if (computed !== record.codeChallenge) return null;
  }
  return record.identity;
}
