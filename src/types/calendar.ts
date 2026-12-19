export interface Birthday {
  id: string;
  name: string;
  birthDate: string;
  nextDate: string;
  age: number;
}
export interface CalendarEvent {
  birthdayId?: string;
  id: string;
  title: string;
  details: string;
  date: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  category: Category;
  child: string;
  responsible: string;
  participants: string[];
  location: string;
  bringItems: string[];
  createdBy: string;
  createdAt: string;
  start_time?: string;
  end_time?: string;
  created_by?: string;
}
export type Category = "dagis" | "arbete" | "fritid";
export interface EventDraft extends Omit<CalendarEvent, "id" | "createdAt"> {
  confidence: "high" | "medium" | "low";
  needsClarification: string;
}
export interface Settings {
  family: string[];
  groups: Record<string, string>;
}
export interface UploadedImage {
  data: string;
  mimeType: string;
}
export interface ExtractResult {
  events: Array<Omit<EventDraft, "date"> & { date: string | null }>;
}
export type DraftChange = <K extends keyof EventDraft>(
  index: number,
  key: K,
  value: EventDraft[K],
) => void;

export interface SaveEventsResult {
  saved: CalendarEvent[];
  duplicates: CalendarEvent[];
  review: EventDraft[];
}

export interface UploadedDocument {
  name: string;
  data: string;
}
