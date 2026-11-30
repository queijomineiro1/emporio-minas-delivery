import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css"; // sync-check

createRoot(document.getElementById("root")!).render(<App />);
