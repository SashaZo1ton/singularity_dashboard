import { lazy, Suspense } from "react";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";

/**
 * 404 is loaded on demand. It is a whole page that almost no visitor reaches,
 * and keeping it in the entry chunk meant everyone paid for it.
 */
const NotFound = lazy(() => import("./pages/NotFound"));
/** On demand too: only signed-in visitors open it. */
const Account = lazy(() => import("./pages/Account"));

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/account"} component={Account} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

/**
 * The HUD is a dark-only design — the shell paints #030810 unconditionally and
 * the whole palette is built around cyan-on-near-black. The provider used to
 * default to "light", which meant the `dark` class was never applied and any
 * component relying on a `dark:` variant rendered against the wrong palette.
 *
 * This shell used to also mount a `<Toaster>` and a `<TooltipProvider>`. No
 * `toast()` was ever called and no `<Tooltip>` was ever rendered — the app
 * announces things through BreakthroughToast and native `title` attributes —
 * so both were pure download cost on the critical path.
 */
function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <Suspense fallback={null}>
          <Router />
        </Suspense>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
