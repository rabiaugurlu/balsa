import type { Metadata } from "next";
import { StaffPage } from "@/components/desk/staff-shell";
import { CheckRunner } from "@/components/support/check-runner";
import { CHECK_LIST } from "@/lib/checks";
import type { Results } from "@/lib/db/calls";
import { compare, middleTime, mustBePerfect, passed } from "@/lib/runs";
import { onlyFor } from "@/lib/session";
import { supportState } from "@/lib/support";

export const metadata: Metadata = { title: "Model update" };

const PERFECT = CHECK_LIST.filter((c) => c.perfect);

export default async function ModelPage() {
  const { live, liveRun, nextRun, nextModel, pause, connected } = await supportState(await onlyFor("support"));
  const perfect = (r: Results) => `${PERFECT.length - mustBePerfect(CHECK_LIST, r).length}/${PERFECT.length}`;
  const rows: [string, (r: Results) => string][] = [
    ["Checks passed", (r) => `${passed(r)}/${CHECK_LIST.length}`],
    ["Health and rules", perfect],
    ["Answers that got worse", (r) => (r === nextRun?.results && liveRun ? String(compare(liveRun.results, r).broken.length || "None") : "")],
    ["Answer time", (r) => `${middleTime(r)} s`],
  ];

  return (
    <StaffPage title="Model update" text="The same 30 checks for both models. A newer model is not always a better one.">
      {!connected ? (
        <p>AI is not connected, so there are no models to compare yet.</p>
      ) : (
        <>
          <table className="w-full max-w-[52rem] text-left">
            <thead>
              <tr className="border-b border-line align-bottom"><td /><th scope="col" className="py-3 pr-4 font-normal wrap-anywhere text-muted">Now: {live.model}</th><th scope="col" className="py-3 font-normal wrap-anywhere text-muted">New: {nextModel}</th></tr>
            </thead>
            <tbody>
              {rows.map(([name, show]) => (
                <tr key={name} className="border-b border-line">
                  <th scope="row" className="py-5 pr-4 font-[550]">{name}</th>
                  <td className="pr-4 font-display text-28">{liveRun ? show(liveRun.results) : "–"}</td>
                  <td className="font-display text-28">{nextRun ? show(nextRun.results) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {nextModel === live.model ? (
            <p>You are on the new model. You can go back under History.</p>
          ) : !liveRun ? (
            <CheckRunner checks={CHECK_LIST} before={null} instructions={live.instructions} pause={pause} label="Check the model in use" />
          ) : (
            <CheckRunner checks={CHECK_LIST} before={liveRun.results} known={nextRun} instructions={live.instructions} next pause={pause} label="Check the new model" publish={{ issue: null, title: "Model update", label: "Switch to the new model" }} />
          )}
        </>
      )}
    </StaffPage>
  );
}
