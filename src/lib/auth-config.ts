import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization } from "better-auth/plugins/organization";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@/db/schema";
import { hashPassword, verifyPassword } from "./password";
import { sendEmail } from "./email";

export type AuthEnv = {
  APP_URL: string;
  BETTER_AUTH_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
};

export const googleEnabled = (env: AuthEnv) => Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

function slugify(s: string) {
  const base =
    s
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean)
      .join("-")
      .slice(0, 32) || "workspace";
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

/** Returns the user's workspace id, creating "<First name>'s workspace" (owner) if they have none. */
async function ensureWorkspace(db: DrizzleD1Database<typeof schema>, userId: string) {
  const existing = await db.query.member.findFirst({ where: eq(schema.member.userId, userId) });
  if (existing) return existing.organizationId;
  const u = await db.query.user.findFirst({ where: eq(schema.user.id, userId) });
  const first = u?.name?.split(" ")[0];
  const name = first ? `${first}'s workspace` : "My workspace";
  const orgId = crypto.randomUUID();
  const now = new Date();
  await db.batch([
    db.insert(schema.organization).values({ id: orgId, name, slug: slugify(name), createdAt: now }),
    db.insert(schema.member).values({ id: crypto.randomUUID(), organizationId: orgId, userId, role: "owner", createdAt: now }),
  ]);
  return orgId;
}

export function createAuth(env: AuthEnv, db: DrizzleD1Database<typeof schema>) {
  return betterAuth({
    appName: "KPIBEAM",
    baseURL: env.APP_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      autoSignIn: true,
      revokeSessionsOnPasswordReset: true,
      password: { hash: hashPassword, verify: verifyPassword },
      sendResetPassword: async ({ user, url }) => {
        await sendEmail(env, {
          to: user.email,
          subject: "Reset your KPIBEAM password",
          text: `Hi ${user.name},\n\nReset your password here (valid for 1 hour):\n${url}\n\nIf you didn't ask for this, ignore this email.`,
        });
      },
    },
    socialProviders: googleEnabled(env)
      ? {
          google: {
            clientId: env.GOOGLE_CLIENT_ID!,
            clientSecret: env.GOOGLE_CLIENT_SECRET!,
            prompt: "select_account",
          },
        }
      : {},
    account: { accountLinking: { enabled: true, trustedProviders: ["google"] } },
    user: {
      additionalFields: {
        locale: { type: "string", required: false, defaultValue: "en", input: false },
        timezone: { type: "string", required: false, input: false },
      },
    },
    plugins: [
      // "organization" = a KPIBEAM workspace. V1: one per user, user is owner. Teams later via member/invitation.
      organization({
        schema: {
          organization: {
            additionalFields: {
              currency: { type: "string", required: false, input: true },
              timezone: { type: "string", required: false, input: true },
            },
          },
        },
      }),
      nextCookies(),
    ],
    databaseHooks: {
      session: {
        create: {
          // Every login lands in a workspace. First login (email or Google sign-up) creates it.
          before: async (session) => {
            const organizationId = await ensureWorkspace(db, session.userId);
            return { data: { ...session, activeOrganizationId: organizationId } };
          },
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
