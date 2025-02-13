import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Nav } from "@/components/layout/nav";
import NotFound from "@/pages/not-found";
import Chat from "@/pages/chat";
import Characters from "@/pages/characters";
import NewCharacter from "@/pages/new-character";
import AuthPage from "@/pages/auth-page";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/lib/protected-route";

function Router() {
  return (
    <Switch>
      <ProtectedRoute path="/" component={Characters} />
      <Route path="/chat/:id">
        {params => <ProtectedRoute component={() => <Chat params={params} />} />}
      </Route>
      <ProtectedRoute path="/characters" component={Characters} />
      <ProtectedRoute path="/characters/new" component={NewCharacter} />
      <Route path="/auth" component={AuthPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className="min-h-screen flex flex-col">
          <Nav />
          <main className="flex-1">
            <Router />
          </main>
        </div>
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;