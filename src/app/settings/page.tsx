import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import TokenBox from "@/components/TokenBox";
import SettingsForm from "@/components/SettingsForm";

export const dynamic = "force-dynamic";

export default async function Settings() {
  const user = await getUser();
  if (!user) redirect("/login");
  return (
    <>
      <Link href="/">← Back</Link>
      <h1>Settings</h1>
      <SettingsForm timezone={user.timezone} />
      <h2>Extension token</h2>
      <p>Paste this token and your site URL into the Buddy4Learn Sync extension.</p>
      <TokenBox />
    </>
  );
}