import type { AppItem } from "./types";

export const isTodayItem = (item: AppItem) =>
  item.timing === "today" && !item.done;

export const isInboxItem = (item: AppItem) =>
  !item.done && (!item.type || !item.area || !item.timing);

export const isThisWeekItem = (item: AppItem) =>
  item.timing === "this-week" && !item.done;
