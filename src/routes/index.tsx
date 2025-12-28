import { createFileRoute } from "@tanstack/react-router";
import { CanvasStage } from "@/components/canvas/canvas-stage";
import { PropertiesPanel } from "@/components/canvas/properties-panel";
import { Toolbar } from "@/components/canvas/toolbar";
import { useKeyboardShortcuts } from "@/lib/canvas/use-keyboard-shortcuts";

export const Route = createFileRoute("/")({ component: App });

function App() {
  useKeyboardShortcuts();

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden">
      <Toolbar />
      <div className="flex flex-1 overflow-hidden pr-60">
        <div className="flex-1 overflow-hidden">
          <CanvasStage />
        </div>
      </div>
      <PropertiesPanel />
    </div>
  );
}

export default App;
