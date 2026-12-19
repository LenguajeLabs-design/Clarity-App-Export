import { buildBriefContent } from "../lib/morningBriefContent";
import type { AppItem } from "../lib/types";

function item(text: string, overrides: Partial<AppItem> = {}): AppItem {
  return {
    id: text,
    text,
    type: "task",
    area: "work",
    timing: "today",
    done: false,
    doneAt: null,
    projectId: null,
    createdAt: "2026-12-19T00:00:00.000Z",
    updatedAt: "2026-12-19T00:00:00.000Z",
    ...overrides,
  };
}

const inbox = [
  item("Unsorted idea", { type: null, timing: null }),
  item("Plan next week", { area: null, timing: "this-week" }),
];

const cases = [
  {
    name: "Clear day",
    items: [],
    expected: { title: "Good morning · Clear day", body: "Nothing in Today or Inbox." },
  },
  {
    name: "Two inbox items",
    items: [item("Inbox one", { type: null, timing: "later" }), item("Inbox two", { timing: null })],
    expected: { title: "Good morning · Today is clear", body: "Inbox: 2 to triage" },
  },
  {
    name: "Inbox with an item also due this week",
    items: inbox,
    expected: { title: "Good morning · Today is clear", body: "Inbox: 2 to triage · 1 this week" },
  },
  {
    name: "One Today item",
    items: [item("Call the office"), item("Already completed", { done: true })],
    expected: { title: "Good morning · 1 for today", body: "Call the office" },
  },
  {
    name: "Five Today items and three inbox items",
    items: [
      item("Email Jon re: MLRC"),
      inbox[0],
      item("Plan biography unit in full detail"),
      item("Print word banks"),
      item("Update the plan"),
      item("Pack supplies", { area: null }),
      inbox[1],
    ],
    expected: {
      title: "Good morning · 5 for today",
      body: "Email Jon re: MLRC · Plan biography unit in full… · Print word banks · +2 more\nInbox: 3 to triage",
    },
  },
  {
    name: "Long multiline item",
    items: [item("  0123456789\r\nabcdefghij\nABCDEFGHIJKLMNOPQRSTUVWXYZ  ")],
    expected: { title: "Good morning · 1 for today", body: "0123456789 abcdefghij ABCDE…" },
  },
  {
    name: "One item this week",
    items: [item("Prepare slides", { timing: "this-week" })],
    expected: { title: "Good morning · Clear day", body: "Nothing in Today or Inbox. 1 item this week." },
  },
  {
    name: "Two items this week",
    items: [item("Prepare slides", { timing: "this-week" }), item("Book room", { timing: "this-week" })],
    expected: { title: "Good morning · Clear day", body: "Nothing in Today or Inbox. 2 items this week." },
  },
];

for (const { name, items, expected } of cases) {
  const actual = buildBriefContent(items);
  if (actual.title !== expected.title || actual.body !== expected.body) {
    throw new Error(`${name}\nExpected ${JSON.stringify(expected)}\nReceived ${JSON.stringify(actual)}`);
  }
  if (actual.title.length >= 40 || actual.body.length >= 120) {
    throw new Error(`${name} exceeds the notification length budget`);
  }
  console.log(`${name}\n${actual.title}\n${actual.body}\n`);
}
