import { useCallback, useMemo, useState } from "react";
import { AuthPromptContext } from "../authPromptContext";
import AuthPromptDialog from "./AuthPromptDialog";

/**
 * Lets any page open the guest login dialog (same as AI Consultation's) over itself,
 * e.g. "List Your Produce" for a guest. Closing it leaves the user on the page.
 */
export default function AuthPromptProvider({ children }) {
  const [prompt, setPrompt] = useState(null); // { reason } while open

  const openAuthPrompt = useCallback((reason) => setPrompt({ reason }), []);
  const close = useCallback(() => setPrompt(null), []);
  const value = useMemo(() => ({ openAuthPrompt }), [openAuthPrompt]);

  return (
    <AuthPromptContext.Provider value={value}>
      {children}
      {prompt && <AuthPromptDialog reason={prompt.reason} onClose={close} />}
    </AuthPromptContext.Provider>
  );
}
