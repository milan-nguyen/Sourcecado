import { Component, StrictMode, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { AuthGate } from "./AuthGate";
import { landingHash } from "./app/route";
import "./styles.css";

class Boundary extends Component<{ children: ReactNode }, { err: string | null }> {
  state = { err: null as string | null };
  static getDerivedStateFromError(err: Error) {
    return { err: err.message || String(err) };
  }
  componentDidCatch(err: Error, info: ErrorInfo) {
    console.error(err, info.componentStack);
  }
  render() {
    if (this.state.err) {
      return (
        <main className="fatal-error-shell">
          <p className="fatal-error-message">{this.state.err}</p>
        </main>
      );
    }
    return this.props.children;
  }
}

// The dashboard is the landing page: a bare visit opens Home. Links into the
// app (#/chat/…, #/board, …) are left alone, and chat still lives at #/chat.
const landing = landingHash(window.location.hash);
if (landing) {
  history.replaceState(history.state, "", `${window.location.pathname}${window.location.search}${landing}`);
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Boundary>
      <AuthGate>
        <App />
      </AuthGate>
    </Boundary>
  </StrictMode>
);
