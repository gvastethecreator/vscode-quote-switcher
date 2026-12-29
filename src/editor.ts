import * as vscode from "vscode";
import { type QuoteCommand } from "./commands.ts";
import { normalizeQuoteOrder } from "./core/configuration.ts";
import {
  type PlannedEdit,
  type QuoteIssue,
  type TransformRejection,
  isSupportedLanguageId,
} from "./core/model.ts";
import { scanLiteralsBounded } from "./core/scanner.ts";
import { collectLiteralTargets, mapOffsetThroughEdits } from "./core/targets.ts";
import { cycleLiteral, transformLiteral } from "./core/transform.ts";

const MAX_DOCUMENT_LENGTH = 8 * 1024 * 1024;
const MAX_LITERAL_COUNT = 100_000;
const MAX_SELECTION_COUNT = 4_096;

export async function runQuoteCommand(command: QuoteCommand, args: readonly unknown[], completeRanges = false): Promise<void> {
  if (args.length !== 0) {
    warn("invalid-command-arguments");
    return;
  }

  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    warn("no-literal");
    return;
  }
  const { document } = editor;
  if (!isSupportedLanguageId(document.languageId)) {
    warn("unsupported-language");
    return;
  }
  if (editor.selections.length > MAX_SELECTION_COUNT) {
    warn("too-many-selections");
    return;
  }

  const source = document.getText();
  if (source.length > MAX_DOCUMENT_LENGTH) {
    warn("document-too-large");
    return;
  }

  const scan = scanLiteralsBounded(source, document.languageId, MAX_LITERAL_COUNT);
  if (scan.truncated) {
    warn("document-too-complex");
    return;
  }
  const originalSelections = editor.selections.map((selection) => ({
    anchor: document.offsetAt(selection.anchor),
    active: document.offsetAt(selection.active),
  }));
  const collected = collectLiteralTargets(scan.literals, originalSelections, completeRanges);
  const issues = [...collected.issues];

  const order = command.kind === "cycle"
    ? readQuoteOrder(document.languageId, document.uri)
    : undefined;
  const edits: PlannedEdit[] = [];
  for (const { literal, selectionIndexes } of collected.targets) {
    const transformed = command.kind === "cycle"
      ? cycleLiteral(literal, order ?? [])
      : transformLiteral(literal, command.target);
    if (!transformed.ok) {
      issues.push({ reason: transformed.reason, offset: literal.range.start, selectionIndex: selectionIndexes[0] });
      continue;
    }
    if (transformed.changed) {
      edits.push({
        range: literal.range,
        text: transformed.text,
        sourceLength: literal.range.end - literal.range.start,
      });
    }
  }

  if (issues.length) {
    void explainIssues(editor, issues);
    return;
  }
  if (edits.length === 0) return;
  edits.sort((left, right) => left.range.start - right.range.start);
  const applied = await editor.edit(
    (builder) => {
      for (const edit of edits) {
        builder.replace(
          new vscode.Range(document.positionAt(edit.range.start), document.positionAt(edit.range.end)),
          edit.text,
        );
      }
    },
    { undoStopBefore: true, undoStopAfter: true },
  );
  if (!applied) {
    void vscode.window.showWarningMessage("Quote Switcher could not apply the editor change.");
    return;
  }

  editor.selections = originalSelections.map(({ anchor, active }) =>
    new vscode.Selection(
      document.positionAt(mapOffsetThroughEdits(anchor, edits)),
      document.positionAt(mapOffsetThroughEdits(active, edits)),
    ),
  );
}

function readQuoteOrder(languageId: "javascript" | "typescript" | "json" | "jsonc", uri: vscode.Uri) {
  if (languageId === "json" || languageId === "jsonc") return ["double"] as const;
  const configured = vscode.workspace
    .getConfiguration("quoteSwitcher", uri)
    .get<unknown>(`${languageId}.order`);
  return normalizeQuoteOrder(configured);
}

const messages: Record<TransformRejection, string> = {
  "no-literal": "Place every cursor or selection inside a supported string literal.",
  "selection-crosses-boundary": "A selection crosses a string literal boundary.",
  "unsupported-language": "Quote Switcher supports JavaScript, TypeScript, JSON, and JSON with Comments.",
  "unsupported-target": "JSON strings must use double quotes.",
  "malformed-literal": "Quote Switcher cannot safely transform an incomplete or malformed literal.",
  "unsafe-escape": "Quote Switcher cannot prove this escape sequence is safe to transform.",
  "active-interpolation": "Template literals with active substitutions are left unchanged.",
  "tagged-template": "Tagged template literals are left unchanged.",
  "directive-semantics": "This string may be a directive and is left unchanged.",
  "template-position": "A template literal is not allowed in this position.",
  "overlapping-targets": "Selected string literals overlap and cannot be edited safely.",
  "no-safe-target": "No alternate quote style is safe for every selected literal.",
  "document-too-large": "Quote Switcher supports up to 8,388,608 UTF-16 code units per document.",
  "document-too-complex": "This document contains too many string literals to transform safely.",
  "too-many-selections": "Quote Switcher supports up to 4,096 cursors or selections at once.",
  "invalid-command-arguments": "Quote Switcher commands do not accept arguments.",
};

function warn(reason: TransformRejection): void {
  void vscode.window.showWarningMessage(messages[reason]);
}

async function explainIssues(editor: vscode.TextEditor, issues: QuoteIssue[]): Promise<void> {
  const { document } = editor;
  const version = document.version;
  const location = (issue: QuoteIssue) => {
    const pos = document.positionAt(issue.offset);
    return `Selection ${issue.selectionIndex + 1}, line ${pos.line + 1}, column ${pos.character + 1}`;
  };
  issues.sort((a, b) => a.selectionIndex - b.selectionIndex || a.offset - b.offset);
  const first = issues[0];
  const summary = `${messages[first.reason]} ${location(first)}.`;
  if (issues.length === 1) {
    void vscode.window.showWarningMessage(summary);
    return;
  }
  const current = () => !document.isClosed && document.version === version && vscode.window.activeTextEditor === editor;
  const action = `Show ${issues.length} Issues`;
  if (await vscode.window.showWarningMessage(summary, action) !== action || !current()) return;
  const choice = await vscode.window.showQuickPick(
    issues.map(issue => ({ label: location(issue), detail: messages[issue.reason], offset: issue.offset })),
    { title: "Quote Switcher · No changes made", placeHolder: "Go to a selection", matchOnDetail: true },
  );
  if (!choice || !current()) return;
  const position = document.positionAt(choice.offset);
  editor.selection = new vscode.Selection(position, position);
  editor.revealRange(editor.selection, vscode.TextEditorRevealType.InCenterIfOutsideViewport);
}

export async function convertSelectedLiterals(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.selections.some((selection) => selection.isEmpty)) {
    void vscode.window.showWarningMessage("Select ranges containing complete string literals first.");
    return;
  }
  const version = editor.document.version;
  const selections = [...editor.selections];
  const choice = await vscode.window.showQuickPick([
    { label: "Double quotes", target: "double" as const },
    { label: "Single quotes", target: "single" as const },
    { label: "Template quotes", target: "template" as const },
  ], { title: "Convert Complete Literals in Selected Ranges" });
  if (!choice) return;
  if (vscode.window.activeTextEditor !== editor || editor.document.version !== version ||
    editor.selections.length !== selections.length || selections.some((selection, index) => !selection.isEqual(editor.selections[index]))) {
    void vscode.window.showWarningMessage("The editor or selection changed. Select the ranges again.");
    return;
  }
  await runQuoteCommand({ kind: "convert", target: choice.target }, [], true);
}
