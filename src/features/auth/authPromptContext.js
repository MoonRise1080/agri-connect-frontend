import { createContext, useContext } from "react";

export const AuthPromptContext = createContext(null);

/** `openAuthPrompt(reason)`: shows the guest login dialog over the current page. Inside <AuthPromptProvider>. */
export function useAuthPrompt() {
  const context = useContext(AuthPromptContext);
  if (!context) {
    throw new Error("useAuthPrompt must be used inside <AuthPromptProvider>");
  }
  return context;
}
