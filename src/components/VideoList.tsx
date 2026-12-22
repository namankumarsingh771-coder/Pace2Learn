"use client";
import { useState } from "react";
import MarkDone from "./MarkDone";

type Item = { id: string; title: string; ytVideoId: string };

export default function VideoList({
  items,
  playlistId,
  undo = false,
  initial = 5,
  empty,
}: {
  items: Item[];
  playlistId: string;
  undo?: boolean;
  initial?: number;
  empty: string;
}) {
  const [open, setOpen] = useState(false);

  if (items.length === 0) return <small>{empty}</small>;

  const shown = open ? items : items.slice(0, initial);
  const hidden = items.length - shown.length;

  return (
    <>
      <ul>
        {shown.map((v) => (
          <li key={v.id}>
            {v.title}
            <MarkDone playlistId={playlistId} ytVideoId={v.ytVideoId} undo={undo} />
          </li>
        ))}
      </ul>
      {items.length > initial && (
        <button className="ghost" onClick={() => setOpen(!open)}>
          {open ? "Show less" : `View more (${hidden} more)`}
        </button>
      )}
    </>
  );
}