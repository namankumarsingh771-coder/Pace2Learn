import { createHash } from "crypto";
import { getServerSession, type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { clientIp, rateLimit } from "./ratelimit";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 90 },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: { username: { label: "Username" }, password: { label: "Password", type: "password" } },
      async authorize(c, req) {
        const username = c?.username?.trim().toLowerCase();
        if (!username || !c?.password) return null;
        if (!(await rateLimit(`login:${clientIp(req?.headers)}:${username}`, 10, 900))) return null;
        const u = await prisma.user.findUnique({ where: { username } });
        if (!u || !(await bcrypt.compare(c.password, u.passwordHash))) return null;
        return { id: u.id, name: u.username };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.uid = user.id;
      return token;
    },
    session({ session, token }) {
      (session.user as any).id = token.uid;
      return session;
    },
  },
};

export async function getUser() {
  const s = await getServerSession(authOptions);
  const id = (s?.user as any)?.id;
  return id ? prisma.user.findUnique({ where: { id } }) : null;
}

/** For the browser extension: Authorization: Bearer <token> */
export async function userFromToken(req: Request) {
  const t = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!t) return null;
  return prisma.user.findUnique({
    where: { apiTokenHash: createHash("sha256").update(t).digest("hex") },
  });
}