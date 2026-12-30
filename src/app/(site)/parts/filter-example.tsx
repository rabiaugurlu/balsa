"use client";

import { useState } from "react";
import { Chip } from "@/components/ui/chip";

const KINDS = ["All", "First class", "Pilates", "Yoga"];

export function FilterExample() {
  const [kind, setKind] = useState("All");
  return (
    <div role="group" aria-label="Kind of class" className="flex flex-wrap gap-2">
      {KINDS.map((name) => <Chip key={name} on={name === kind} onClick={() => setKind(name)}>{name}</Chip>)}
    </div>
  );
}
