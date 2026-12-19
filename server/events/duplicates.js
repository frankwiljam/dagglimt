const normalize = (value = "") => {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase("sv-SE")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
};
const normalizeList = (values = []) => {
  return [...new Set(values.map(normalize))].sort().join("|");
};
function sameContent(left, right) {
  for (const field of [
    "title",
    "details",
    "startTime",
    "endTime",
    "child",
    "responsible",
    "location",
  ]) {
    if (normalize(left[field]) !== normalize(right[field])) {
      return false;
    }
  }
  return (
    Boolean(left.allDay) === Boolean(right.allDay) &&
    normalizeList(left.participants) === normalizeList(right.participants) &&
    normalizeList(left.bringItems) === normalizeList(right.bringItems)
  );
}
function similarTitle(left, right) {
  const a = normalize(left),
    b = normalize(right);
  if (a === b) {
    return true;
  }
  const wordsA = new Set(a.split(" ").filter(Boolean));
  const wordsB = new Set(b.split(" ").filter(Boolean));
  const overlap = [...wordsA].filter((word) => {
    return wordsB.has(word);
  }).length;
  return overlap / new Set([...wordsA, ...wordsB]).size >= 0.5;
}
export function duplicateMatch(event, candidates) {
  const exact = candidates.find((candidate) => {
    return event.date === candidate.date && sameContent(event, candidate);
  });
  if (exact) {
    return { kind: "exact", event: exact };
  }
  const possible = candidates.find((candidate) => {
    if (event.date !== candidate.date) {
      return false;
    }
    if (
      event.startTime &&
      candidate.startTime &&
      event.startTime !== candidate.startTime
    ) {
      return false;
    }
    // Explicitly different children are separate events; broad/unknown scopes need review.
    const children = [normalize(event.child), normalize(candidate.child)];
    if (
      children.every((child) => {
        return ["sam", "robin"].includes(child);
      }) &&
      children[0] !== children[1]
    ) {
      return false;
    }
    return similarTitle(event.title, candidate.title);
  });
  return possible ? { kind: "possible", event: possible } : null;
}
