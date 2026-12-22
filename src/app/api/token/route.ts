import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";

export async function POST() {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const token = "b4l_" + randomBytes(24).toString("hex");
  await prisma.user.update({
    where: { id: user.id },
    data: { apiTokenHash: createHash("sha256").update(token).digest("hex") },
  });
  return Response.json({ token }); // shown once; only the hash is stored
}