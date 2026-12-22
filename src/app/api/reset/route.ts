import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { newRecoveryCode, normCode } from "@/lib/codes";

export async function POST(req: Request) {
  const { username, recoveryCode, newPassword } = await req.json();
  const u = String(username ?? "").trim().toLowerCase();
  if (!(await rateLimit(`reset:${clientIp(req.headers)}:${u}`, 5, 3600)))
    return new Response("Too many attempts. Try again later.", { status: 429 });
  if (String(newPassword ?? "").length < 8)
    return new Response("Password must be at least 8 characters", { status: 400 });

  const user = await prisma.user.findUnique({ where: { username: u } });
  if (!user || !(await bcrypt.compare(normCode(String(recoveryCode ?? "")), user.recoveryHash)))
    return new Response("Wrong username or recovery code", { status: 400 });

  const fresh = newRecoveryCode(); // each code works once
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(newPassword, 10), recoveryHash: await bcrypt.hash(fresh, 10) },
  });
  return Response.json({ recoveryCode: fresh });
}