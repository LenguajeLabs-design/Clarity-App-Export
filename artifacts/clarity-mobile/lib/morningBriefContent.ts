import { isInboxItem, isThisWeekItem, isTodayItem } from "./itemFilters";
import type { AppItem } from "./types";

export interface BriefContent {
  title: string;
  body: string;
}

function shortenItemText(text: string): string {
  const singleLine = text.replace(/\r\n|[\r\n\u2028\u2029]/g, " ").trim();
  const characters = Array.from(singleLine);
  return characters.length > 28
    ? `${characters.slice(0, 27).join("")}…`
    : singleLine;
}

export function buildBriefContent(items: AppItem[]): BriefContent {
  const today = items.filter(isTodayItem);
  const inboxCount = items.filter(isInboxItem).length;
  const inboxLine = `Inbox: ${inboxCount} to triage`;

  if (today.length > 0) {
    const entries = today.slice(0, 3).map((item) => shortenItemText(item.text));
    if (today.length > 3) entries.push(`+${today.length - 3} more`);
    return {
      title: `Good morning · ${today.length} for today`,
      body: entries.join(" · ") + (inboxCount ? `\n${inboxLine}` : ""),
    };
  }

  const weekCount = items.filter(isThisWeekItem).length;
  if (inboxCount > 0) {
    return {
      title: "Good morning · Today is clear",
      body: inboxLine + (weekCount ? ` · ${weekCount} this week` : ""),
    };
  }

  return {
    title: "Good morning · Clear day",
    body: "Nothing in Today or Inbox." +
      (weekCount ? ` ${weekCount} ${weekCount === 1 ? "item" : "items"} this week.` : ""),
  };
}
