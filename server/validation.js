export function isValidEventInput(event) {
  if (
    !event ||
    typeof event !== "object" ||
    typeof event.title !== "string" ||
    !event.title.trim() ||
    typeof event.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(event.date)
  ) {
    return false;
  }
  const parsedDate = new Date(`${event.date}T12:00:00Z`);
  if (
    !Number.isFinite(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== event.date
  ) {
    return false;
  }
  for (const field of ["startTime", "endTime"]) {
    if (event[field] && !/^([01]\d|2[0-3]):[0-5]\d$/.test(event[field])) {
      return false;
    }
  }
  for (const field of [
    "details",
    "startTime",
    "endTime",
    "category",
    "child",
    "responsible",
    "location",
    "source",
    "createdBy",
  ]) {
    if (event[field] !== undefined && typeof event[field] !== "string") {
      return false;
    }
  }
  for (const field of ["participants", "bringItems"]) {
    if (
      event[field] !== undefined &&
      (!Array.isArray(event[field]) ||
        !event[field].every((value) => {
          return typeof value === "string";
        }))
    ) {
      return false;
    }
  }
  return event.allDay === undefined || typeof event.allDay === "boolean";
}
export function isValidExtractionInput(input) {
  if (!input || typeof input !== "object") {
    return false;
  }
  const { text = "", image, document, submitter = "" } = input;
  if (typeof text !== "string" || typeof submitter !== "string") {
    return false;
  }
  if (
    image &&
    (typeof image !== "object" ||
      !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(image.mimeType) ||
      typeof image.data !== "string" ||
      !image.data)
  ) {
    return false;
  }
  if (
    document &&
    (typeof document !== "object" ||
      typeof document.name !== "string" ||
      typeof document.data !== "string")
  ) {
    return false;
  }
  return Boolean(text.trim() || image || document);
}
