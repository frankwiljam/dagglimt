export function normalizeAudience(
  event,
  submitter = event.createdBy || "",
  preschoolExtraction = false,
) {
  const category =
    event.category === "dagis"
      ? "dagis"
      : ["jobb", "arbete"].includes(event.category)
        ? "arbete"
        : "fritid";
  const children = ["Robin", "Sam"];
  let participants;
  if (category === "dagis" && (preschoolExtraction || !event.participants?.length)) {
    participants =
      event.child === "Båda barnen"
        ? children
        : children.filter((name) => {
            return (
              (event.child || "").includes(name) ||
              (event.participants || []).includes(name)
            );
          });
  } else {
    participants = [...new Set(event.participants || [])];
    if (category !== "dagis" && !participants.length && submitter) {
      participants = [submitter];
    }
  }
  const affectedChildren = children.filter((name) => {
    return participants.includes(name);
  });
  return {
    ...event,
    category,
    responsible: "",
    participants,
    child:
      category === "dagis"
        ? affectedChildren.length === 2
          ? "Båda barnen"
          : affectedChildren[0] || ""
        : "",
  };
}
