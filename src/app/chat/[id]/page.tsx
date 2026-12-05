"use client";

import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { InquiryChatRoom } from "@/components/InquiryChatRoom";

function ChatInner() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const emailQ = search.get("email") || "";
  return (
    <div className="sec">
      <InquiryChatRoom id={id} emailQ={emailQ} />
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<p className="sec mut">Loading…</p>}>
      <ChatInner />
    </Suspense>
  );
}
