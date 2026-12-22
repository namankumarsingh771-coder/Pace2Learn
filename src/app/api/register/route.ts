import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { newRecoveryCode } from "@/lib/codes";
import { validTz } from "@/lib/pace";

export async function POST(req: Request) {
  if (!(await rateLimit(`register:${clientIp(req.headers)}`, 30, 3600)))
    return new Response("Too many attempts. Try again later.", { status: 429 });

  const { username, password, timezone } = await req.json();
  const u = String(username ?? "").trim().toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(u))
    return new Response("Username: 3-20 letters, numbers or _", { status: 400 });
  if (String(password ?? "").length < 8)
    return new Response("Password must be at least 8 characters", { status: 400 });

  const code = newRecoveryCode();
  try {
    await prisma.user.create({
      data: {
        username: u,
        passwordHash: await bcrypt.hash(password, 10),
        recoveryHash: await bcrypt.hash(code, 10),
        timezone: typeof timezone === "string" && validTz(timezone) ? timezone : "Asia/Kolkata",
      },
    });
  } catch {
    return new Response("Username already taken", { status: 409 });
  }
  return Response.json({ recoveryCode: code });
}