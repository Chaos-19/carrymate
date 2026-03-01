import type { BackendProvider } from "./contracts";
import { createCustomAdapter } from "./providers/customAdapter";
import { createSupabaseAdapter } from "./providers/supabaseAdapter";

const DEFAULT_PROVIDER: BackendProvider = "supabase";

function parseProvider(rawProvider: string | undefined): BackendProvider {
  const normalized = (rawProvider || DEFAULT_PROVIDER).toLowerCase();
  if (normalized === "custom") return "custom";
  return "supabase";
}

const selectedProvider = parseProvider(import.meta.env.VITE_BACKEND_PROVIDER);

export const backendProvider: BackendProvider = selectedProvider;

export const backendAdapter =
  selectedProvider === "custom"
    ? createCustomAdapter()
    : createSupabaseAdapter();

export const backendClient = backendAdapter.client;

export type { AuthSession, AuthUser, BackendProvider } from "./contracts";

