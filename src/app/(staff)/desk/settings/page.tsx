import type { Metadata } from "next";
import { Act } from "@/components/act";
import { StaffPage } from "@/components/desk/staff-shell";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { AI_RULES } from "@/data/ai-rules";
import { aiIsConnected } from "@/lib/ai/ask";
import { onlyFor } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { ai_on: on } = await onlyFor("owner");
  const connected = aiIsConnected();
  return (
    <StaffPage title="What AI can do here" text="AI checks this list first. Only the studio can change it, never a message.">
      <Card className="flex flex-wrap items-center justify-between gap-5">
        <div className="grid gap-1">
          <h2 className="text-28">{!connected ? "AI is not connected" : on ? "AI is on" : "AI is off"}</h2>
          <p className="text-muted">{!connected ? "No key is set. Plain price and time questions are still answered from your lists. A person reads the rest." : on ? "Turn it off and only plain price and time questions are answered, from your lists. A person reads the rest." : "Plain price and time questions are answered from your lists. A person reads the rest."}</p>
        </div>
        {connected && <Act to="set-ai" data={{ on: !on }} look={on ? "quiet" : "main"} size="small">{on ? "Turn AI off" : "Turn AI on"}</Act>}
      </Card>
      <ul>
        {AI_RULES.map((rule) => (
          <li key={rule.what} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-b border-line py-4">
            <span className="grid leading-snug"><strong className="font-[550]">{rule.what}</strong><span className="text-small text-muted">{rule.how}</span></span>
            <Tag tone={rule.tone}>{rule.who}</Tag>
          </li>
        ))}
      </ul>
    </StaffPage>
  );
}
