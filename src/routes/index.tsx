import { createFileRoute } from "@tanstack/react-router";
import ThemeToggle from "@/components/shared/theme-toggle";

export const Route = createFileRoute("/")({ component: App });

function App() {
  return (
    <div className="flex h-screen flex-col items-center justify-center">
      <h1>Hello World</h1>
      <ThemeToggle />
    </div>
  );
}

export default App;
