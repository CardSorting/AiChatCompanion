import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Nav } from "@/components/layout/nav";
import NotFound from "@/pages/not-found";
import Chat from "@/pages/chat";
import Characters from "@/pages/characters";
import NewCharacter from "@/pages/new-character";
import Profile from "@/pages/profile";
import AuthPage from "@/pages/auth-page";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/lib/protected-route";
import { Helmet } from "react-helmet";
import { useWebSocket } from "@/hooks/use-websocket";

// Separate component for WebSocket connection
function WebSocketHandler() {
  useWebSocket();
  return null;
}

function Router() {
  return (
    <Switch>
      <ProtectedRoute path="/" component={Characters} />
      <Route path="/chat/:id">
        {params => <Chat params={params} />}
      </Route>
      <ProtectedRoute path="/characters" component={Characters} />
      <ProtectedRoute path="/characters/new" component={NewCharacter} />
      <ProtectedRoute path="/profile" component={Profile} />
      <Route path="/auth" component={AuthPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Helmet>
          <html lang="en" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <link rel="sitemap" type="application/xml" href="/sitemap.xml" />
        </Helmet>
        <div className="min-h-screen flex flex-col">
          <Nav />
          <main id="main-content" className="flex-1" role="main">
            <Router />
          </main>
          {/* WebSocket connection is established only when auth is available */}
          <WebSocketHandler />
        </div>
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;