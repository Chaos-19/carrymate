import {
  createClient,
  type Session,
  type User,
} from "@supabase/supabase-js";
import type { Database } from "../../../types/database";
import type {
  AdapterAuthApi,
  AdapterClientApi,
  AuthSession,
  AuthUser,
  BackendAdapter,
} from "../contracts";

const DEFAULT_SUPABASE_URL = "https://gbijjmznktygebnfzbwk.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdiaWpqbXpua3R5Z2VibmZ6YndrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAxMDIzNzUsImV4cCI6MjA4NTY3ODM3NX0.UcsxC5IeqFKLXQc2fAT0KEMz9QGBoW2s5EgcW5s9Kec";

function mapUser(user: User | null): AuthUser | null {
  if (!user) return null;

  return {
    id: user.id,
    email: user.email ?? null,
  };
}

function mapSession(session: Session | null): AuthSession | null {
  if (!session) return null;

  return {
    user: mapUser(session.user),
    access_token: session.access_token ?? null,
    refresh_token: session.refresh_token ?? null,
    expires_at: session.expires_at ?? null,
  };
}

export function createSupabaseAdapter(): BackendAdapter {
  const supabaseUrl =
    import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const supabaseAnonKey =
    import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

  const supabaseClient = createClient<Database>(supabaseUrl, supabaseAnonKey);

  const auth: AdapterAuthApi = {
    async getUser() {
      const { data, error } = await supabaseClient.auth.getUser();
      return {
        data: { user: mapUser(data.user) },
        error: (error as Error | null) ?? null,
      };
    },
    async getSession() {
      const { data, error } = await supabaseClient.auth.getSession();
      return {
        data: { session: mapSession(data.session) },
        error: (error as Error | null) ?? null,
      };
    },
    onAuthStateChange(callback) {
      const { data } = supabaseClient.auth.onAuthStateChange(
        (event, session) => {
          callback(event, mapSession(session));
        },
      );

      return {
        data: {
          subscription: {
            unsubscribe: () => data.subscription.unsubscribe(),
          },
        },
      };
    },
    async signInWithPassword(credentials) {
      const { error } = await supabaseClient.auth.signInWithPassword(
        credentials,
      );
      return {
        data: null,
        error: (error as Error | null) ?? null,
      };
    },
    async signUp(payload) {
      const { error } = await supabaseClient.auth.signUp(payload);
      return {
        data: null,
        error: (error as Error | null) ?? null,
      };
    },
    async signOut() {
      const { error } = await supabaseClient.auth.signOut();
      return {
        data: null,
        error: (error as Error | null) ?? null,
      };
    },
    async resetPasswordForEmail(email, options) {
      const { error } = await supabaseClient.auth.resetPasswordForEmail(
        email,
        options,
      );
      return {
        data: null,
        error: (error as Error | null) ?? null,
      };
    },
  };

  const client: AdapterClientApi = {
    auth,
    from: supabaseClient.from.bind(supabaseClient),
    rpc: supabaseClient.rpc.bind(supabaseClient),
    channel: supabaseClient.channel.bind(supabaseClient),
  };

  return {
    provider: "supabase",
    client,
  };
}

