export type BackendProvider = "supabase" | "custom";

export interface AuthUser {
  id: string;
  email: string | null;
}

export interface AuthSession {
  user: AuthUser | null;
  access_token: string | null;
  refresh_token: string | null;
  expires_at: number | null;
}

export type AuthStateChangeCallback = (
  event: string,
  session: AuthSession | null,
) => void;

export interface AuthSubscription {
  unsubscribe: () => void;
}

export interface AuthResponse<TData> {
  data: TData;
  error: Error | null;
}

export interface AdapterAuthApi {
  getUser: () => Promise<AuthResponse<{ user: AuthUser | null }>>;
  getSession: () => Promise<AuthResponse<{ session: AuthSession | null }>>;
  onAuthStateChange: (
    callback: AuthStateChangeCallback,
  ) => { data: { subscription: AuthSubscription } };
  signInWithPassword: (
    credentials: { email: string; password: string },
  ) => Promise<AuthResponse<Record<string, unknown> | null>>;
  signUp: (payload: {
    email: string;
    password: string;
    options?: {
      data?: Record<string, unknown>;
      emailRedirectTo?: string;
    };
  }) => Promise<AuthResponse<Record<string, unknown> | null>>;
  signOut: () => Promise<AuthResponse<Record<string, unknown> | null>>;
  resetPasswordForEmail: (
    email: string,
    options: { redirectTo: string },
  ) => Promise<AuthResponse<Record<string, unknown> | null>>;
}

export interface AdapterClientApi {
  auth: AdapterAuthApi;
  from: (table: string) => any;
  rpc: (fn: string, args?: Record<string, unknown>) => Promise<any>;
  channel: (name: string) => any;
}

export interface BackendAdapter {
  provider: BackendProvider;
  client: AdapterClientApi;
}

