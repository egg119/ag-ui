import { describe, it, expect } from "vitest";
import { EventType } from "@ag-ui/client";
import type { RunFinishedEvent } from "@ag-ui/client";
import { FakeLocalAgent, makeInput, collectEvents } from "./helpers";
import { MastraAgent } from "../mastra";

// A durable agent keeps its stream open across a tool suspension unless the
// caller asks it to close there (Mastra's `closeOnSuspend`). AG-UI reads the
// interrupt and the end of the run off that stream, so a stream that stays
// open means no RUN_FINISHED and a request that hangs until the run resumes.
function textChunks() {
  return [
    { type: "text-delta", payload: { text: "Hello" } },
    { type: "finish", payload: {} },
  ];
}

function runFinished(events: { type: string }[]): RunFinishedEvent | undefined {
  return events.find(
    (e): e is RunFinishedEvent => e.type === EventType.RUN_FINISHED,
  );
}

describe("closeOnSuspend on the run() stream", () => {
  it("asks a local agent to close its stream at a suspension", async () => {
    const fake = new FakeLocalAgent({ streamChunks: textChunks() });
    const agent = new MastraAgent({
      agentId: "test-agent",
      agent: fake as any,
      resourceId: "resource-1",
    });

    await collectEvents(agent, makeInput());

    expect(fake.lastStreamOpts?.closeOnSuspend).toBe(true);
  });

  it("still reaches RUN_FINISHED", async () => {
    const fake = new FakeLocalAgent({ streamChunks: textChunks() });
    const agent = new MastraAgent({
      agentId: "test-agent",
      agent: fake as any,
      resourceId: "resource-1",
    });

    const events = await collectEvents(agent, makeInput());

    expect(runFinished(events)).toBeTruthy();
  });
});
