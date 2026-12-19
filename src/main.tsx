import { ReadOnlyCalendar } from "./components/ReadOnlyCalendar";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";
const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing application root");
}
createRoot(root).render(
  window.location.pathname.endsWith("/embed/") ? <ReadOnlyCalendar /> : <App />,
);
