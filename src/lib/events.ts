import type { EventDraft } from "../types/calendar";
export const blankEvent = (by: string): EventDraft => {
  return {
    title: "",
    details: "",
    date: "",
    startTime: "",
    endTime: "",
    allDay: false,
    category: "fritid",
    child: "",
    responsible: "",
    participants: by ? [by] : [],
    location: "",
    bringItems: [],
    confidence: "high",
    needsClarification: "",
    createdBy: by || "",
  };
};
