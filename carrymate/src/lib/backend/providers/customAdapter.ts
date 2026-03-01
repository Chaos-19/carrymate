import type {
  AdapterAuthApi,
  AdapterClientApi,
  BackendAdapter,
} from "../contracts";

const NOT_IMPLEMENTED_MESSAGE =
  "Custom backend adapter is not implemented yet. " +
  "Implement src/lib/backend/providers/customAdapter.ts for your backend, " +
  "or set VITE_BACKEND_PROVIDER=supabase.";

function makeNotImplementedError(): Error {
  return new Error(NOT_IMPLEMENTED_MESSAGE);
}

function createUnsupportedQueryBuilder() {
  const resultPromise = Promise.resolve({
    data: null,
    error: makeNotImplementedError(),
  });

  let proxy: any;

  const handler: ProxyHandler<any> = {
    get(_target, prop) {
      if (prop === "then") return resultPromise.then.bind(resultPromise);
      if (prop === "catch") return resultPromise.catch.bind(resultPromise);
      if (prop === "finally") return resultPromise.finally.bind(resultPromise);
      if (prop === Symbol.toStringTag) return "UnsupportedQueryBuilder";

      return () => proxy;
    },
    apply() {
      return proxy;
    },
  };

  proxy = new Proxy(() => proxy, handler);
  return proxy;
}

function createUnsupportedChannel() {
  const channel = {
    on: () => channel,
    subscribe: () => channel,
    unsubscribe: () => undefined,
  };

  return channel;
}

export function createCustomAdapter(): BackendAdapter {
  const auth: AdapterAuthApi = {
    async getUser() {
      return {
        data: { user: null },
        error: makeNotImplementedError(),
      };
    },
    async getSession() {
      return {
        data: { session: null },
        error: makeNotImplementedError(),
      };
    },
    onAuthStateChange() {
      return {
        data: {
          subscription: {
            unsubscribe: () => undefined,
          },
        },
      };
    },
    async signInWithPassword() {
      return {
        data: null,
        error: makeNotImplementedError(),
      };
    },
    async signUp() {
      return {
        data: null,
        error: makeNotImplementedError(),
      };
    },
    async signOut() {
      return {
        data: null,
        error: makeNotImplementedError(),
      };
    },
    async resetPasswordForEmail() {
      return {
        data: null,
        error: makeNotImplementedError(),
      };
    },
  };

  const client: AdapterClientApi = {
    auth,
    from: () => createUnsupportedQueryBuilder(),
    rpc: async () => ({
      data: null,
      error: makeNotImplementedError(),
    }),
    channel: () => createUnsupportedChannel(),
  };

  return {
    provider: "custom",
    client,
  };
}

