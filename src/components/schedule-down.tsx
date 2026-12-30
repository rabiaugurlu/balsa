import { CONTACT } from "@/data/site";
import { ButtonAnchor } from "./ui/button";
import { Card } from "./ui/card";

/** Shown in place of the classes when the database doesn't answer. */
export function ScheduleDown() {
  return (
    <Card tone="sage" className="grid justify-items-start gap-4">
      <h3 className="text-28 tablet:text-32">The schedule did not load</h3>
      <p>Try again in a minute. You can also call us at {CONTACT.phone}.</p>
      {/* A full reload on purpose: it asks the server again. */}
      <ButtonAnchor href="" size="small">Try again</ButtonAnchor>
    </Card>
  );
}
