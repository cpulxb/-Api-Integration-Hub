import { Route, Switch } from "wouter";
import { AppProvider } from "./contexts/AppContext";
import { Layout } from "./components/Layout";
import Landing from "./pages/Landing";
import PlaygroundPage from "./pages/PlaygroundPage";
import ModelsPage from "./pages/ModelsPage";
import DocsPage from "./pages/DocsPage";
import NotFound from "./pages/not-found";

export default function App() {
  return (
    <AppProvider>
      <Layout>
        <Switch>
          <Route path="/" component={Landing} />
          <Route path="/playground" component={PlaygroundPage} />
          <Route path="/models" component={ModelsPage} />
          <Route path="/docs" component={DocsPage} />
          <Route component={NotFound} />
        </Switch>
      </Layout>
    </AppProvider>
  );
}
