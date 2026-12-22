import Link from "next/link";

export default function Privacy() {
  return (
    <>
      <Link href="/">← Back</Link>
      <h1>Privacy</h1>
      <p>Buddy4Learn stores your username, a hashed password, a hashed recovery code, the playlists you choose to track, and your progress and daily history.</p>
      <p>The Buddy4Learn Sync extension runs on youtube.com. It first asks the server which videos you track, and only sends the video ID and watch time for those videos. It does not read or send your other viewing, your history, or any other page content.</p>
      <p>Syllabus text and transcripts of videos in playlists you track are sent to Google's Gemini API to compare them. Nothing is sold or shared for advertising.</p>
      <p>You can delete your account and all data at any time from Settings.</p>
      <p>Contact: replace-with-your-email@example.com</p>
      <p>Syllabus text and video transcripts are sent to Google's Gemini API. On Google's free tier, Google may use this content to improve its products, so please don't paste anything private.</p>
    </>
  );
}