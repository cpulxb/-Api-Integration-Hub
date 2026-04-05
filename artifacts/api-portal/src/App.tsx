import { useEffect, useState } from "react";
import { AppProvider } from "./contexts/AppContext";
import { Header } from "./components/Header";
import { HeroSection } from "./components/HeroSection";
import { ConnectionDetails } from "./components/ConnectionDetails";
import { ApiEndpoints } from "./components/ApiEndpoints";
import { ModelList } from "./components/ModelList";
import { CodeExamples } from "./components/CodeExamples";
import { ApiPlayground } from "./components/ApiPlayground";
import { CostCalculator } from "./components/CostCalculator";
import { SetupGuide } from "./components/SetupGuide";
import { Footer } from "./components/Footer";

function PortalApp() {
  const [health, setHealth] = useState<"checking" | "ok" | "error">("checking");
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  useEffect(() => {
    fetch("/api/healthz")
      .then((r) => (r.ok ? setHealth("ok") : setHealth("error")))
      .catch(() => setHealth("error"));
  }, []);

  return (
    <>
      <Header health={health} />
      <main id="main-content">
        <div className="page">
          <HeroSection />
          <ConnectionDetails baseUrl={baseUrl} />
          <ApiEndpoints baseUrl={baseUrl} />
          <ModelList />
          <CodeExamples baseUrl={baseUrl} />
          <ApiPlayground />
          <CostCalculator />
          <SetupGuide />
        </div>
        <Footer baseUrl={baseUrl} />
      </main>
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <PortalApp />
    </AppProvider>
  );
}
