import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EntryEditor } from "@/components/EntryEditor";
import type { EntryDraft } from "@/lib/entries";

describe("EntryEditor typing", () => {
  it("converts roman typed in a ne editor", () => {
    const onSave = async (_d: EntryDraft) => undefined;
    const onDone = async (_d: EntryDraft) => undefined;
    render(
      <EntryEditor
        initial={{
          type: "poem",
          title: "",
          body: "",
          mood: null,
          poet: null,
          source: null,
          tags: [],
          is_favorite: false,
          is_draft: true,
          language: "ne",
        }}
        onSave={onSave}
        onDone={onDone}
      />,
    );
    const textarea = screen.getByRole("textbox", { name: /poem body/i });
    fireEvent.change(textarea, { target: { value: "namaste " } });
    expect(textarea).toHaveValue("नमस्ते ");
  });
});
