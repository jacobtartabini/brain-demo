import type { Session, User } from "@supabase/supabase-js";
import {
  DEMO_USER_EMAIL,
  DEMO_USER_ID,
  DEMO_USER_NAME,
} from "./constants";
import {
  generateId,
  generateShareId,
  getStore,
  saveStore,
} from "./store";

const DEMO_USER: User = {
  id: DEMO_USER_ID,
  email: DEMO_USER_EMAIL,
  app_metadata: {},
  user_metadata: { full_name: DEMO_USER_NAME },
  aud: "authenticated",
  created_at: new Date().toISOString(),
  role: "authenticated",
  updated_at: new Date().toISOString(),
};

const DEMO_SESSION: Session = {
  access_token: "demo-token",
  refresh_token: "demo-refresh",
  expires_in: 3600,
  token_type: "bearer",
  user: DEMO_USER,
};

type Filter =
  | { type: "eq"; column: string; value: unknown }
  | { type: "neq"; column: string; value: unknown }
  | { type: "or"; expression: string };

type QueryState = {
  table: string;
  operation: "select" | "insert" | "update" | "delete";
  columns: string;
  filters: Filter[];
  orderBy?: { column: string; ascending: boolean };
  limitCount?: number;
  single: boolean;
  insertData?: Record<string, unknown> | Record<string, unknown>[];
  updateData?: Record<string, unknown>;
  returnSelect: boolean;
};

function matchesOr(row: Record<string, unknown>, expression: string): boolean {
  const parts = expression.split(",");
  return parts.some((part) => {
    const match = part.trim().match(/^(\w+)\.ilike\.%(.+)%$/);
    if (!match) return false;
    const [, column, term] = match;
    const value = String(row[column] ?? "").toLowerCase();
    return value.includes(term.toLowerCase());
  });
}

function applyFilters(
  rows: Record<string, unknown>[],
  filters: Filter[]
): Record<string, unknown>[] {
  return rows.filter((row) =>
    filters.every((filter) => {
      if (filter.type === "eq") {
        return row[filter.column] === filter.value;
      }
      if (filter.type === "neq") {
        return row[filter.column] !== filter.value;
      }
      if (filter.type === "or") {
        return matchesOr(row, filter.expression);
      }
      return true;
    })
  );
}

function pickColumns(
  row: Record<string, unknown>,
  columns: string
): Record<string, unknown> {
  if (columns === "*") return { ...row };

  const trimmed = columns.trim();
  if (trimmed.includes("profiles!")) {
    const store = getStore();
    const profile = store.profiles.find((p) => p.id === row.creator_id);
    return {
      ...row,
      profiles: profile ? { full_name: profile.full_name } : null,
    };
  }

  const fields = columns.split(",").map((f) => f.trim());
  const result: Record<string, unknown> = {};
  for (const field of fields) {
    if (field in row) result[field] = row[field];
  }
  return result;
}

function getTableRows(table: string): Record<string, unknown>[] {
  const store = getStore();
  switch (table) {
    case "entries":
      return store.entries as unknown as Record<string, unknown>[];
    case "profiles":
      return store.profiles as unknown as Record<string, unknown>[];
    case "categories":
      return store.categories as unknown as Record<string, unknown>[];
    case "files":
      return store.files as unknown as Record<string, unknown>[];
    case "entry_access_logs":
      return store.entry_access_logs as unknown as Record<string, unknown>[];
    case "entry_saves":
      return store.entry_saves as unknown as Record<string, unknown>[];
    default:
      return [];
  }
}

function setTableRows(table: string, rows: Record<string, unknown>[]): void {
  const store = getStore();
  switch (table) {
    case "entries":
      store.entries = rows as typeof store.entries;
      break;
    case "profiles":
      store.profiles = rows as typeof store.profiles;
      break;
    case "categories":
      store.categories = rows as typeof store.categories;
      break;
    case "files":
      store.files = rows as typeof store.files;
      break;
    case "entry_access_logs":
      store.entry_access_logs = rows as typeof store.entry_access_logs;
      break;
    case "entry_saves":
      store.entry_saves = rows as typeof store.entry_saves;
      break;
  }
  saveStore(store);
}

function executeQuery(state: QueryState): { data: unknown; error: null } | { data: null; error: { message: string } } {
  const now = new Date().toISOString();

  if (state.operation === "insert") {
    const rows = getTableRows(state.table);
    const items = Array.isArray(state.insertData)
      ? state.insertData
      : [state.insertData ?? {}];

    const inserted = items.map((item) => {
      const base: Record<string, unknown> = {
        id: (item.id as string) ?? generateId(),
        created_at: (item.created_at as string) ?? now,
        updated_at: (item.updated_at as string) ?? now,
        ...item,
      };

      if (state.table === "entries") {
        base.share_id = base.share_id ?? generateShareId();
        base.save_count = base.save_count ?? 0;
        base.is_postscript = base.is_postscript ?? false;
      }

      return base;
    });

    setTableRows(state.table, [...rows, ...inserted]);
    const data = state.returnSelect ? inserted : null;
    return { data, error: null };
  }

  if (state.operation === "update") {
    let rows = getTableRows(state.table);
    const matching = applyFilters(rows, state.filters);
    const ids = new Set(matching.map((r) => r.id));

    rows = rows.map((row) =>
      ids.has(row.id)
        ? { ...row, ...state.updateData, updated_at: now }
        : row
    );
    setTableRows(state.table, rows);
    return { data: null, error: null };
  }

  if (state.operation === "delete") {
    const rows = getTableRows(state.table);
    const matching = applyFilters(rows, state.filters);
    const ids = new Set(matching.map((r) => r.id));
    setTableRows(
      state.table,
      rows.filter((row) => !ids.has(row.id))
    );
    return { data: null, error: null };
  }

  // select
  let rows = getTableRows(state.table);
  rows = applyFilters(rows, state.filters);

  if (state.orderBy) {
    const { column, ascending } = state.orderBy;
    rows.sort((a, b) => {
      const av = a[column];
      const bv = b[column];
      if (av === bv) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      const cmp = av < bv ? -1 : 1;
      return ascending ? cmp : -cmp;
    });
  }

  if (state.limitCount != null) {
    rows = rows.slice(0, state.limitCount);
  }

  rows = rows.map((row) => pickColumns(row, state.columns));

  if (state.single) {
    if (rows.length === 0) {
      return { data: null, error: { message: "Row not found" } };
    }
    return { data: rows[0], error: null };
  }

  return { data: rows, error: null };
}

class DemoQueryBuilder {
  private state: QueryState;

  constructor(table: string) {
    this.state = {
      table,
      operation: "select",
      columns: "*",
      filters: [],
      single: false,
      returnSelect: false,
    };
  }

  select(columns = "*") {
    if (this.state.operation === "insert") {
      this.state.returnSelect = true;
      this.state.columns = columns;
    } else if (this.state.operation === "delete" || this.state.operation === "update") {
      // no-op for mutating ops
    } else {
      this.state.columns = columns;
    }
    return this;
  }

  insert(data: Record<string, unknown> | Record<string, unknown>[]) {
    this.state.operation = "insert";
    this.state.insertData = data;
    return this;
  }

  update(data: Record<string, unknown>) {
    this.state.operation = "update";
    this.state.updateData = data;
    return this;
  }

  delete() {
    this.state.operation = "delete";
    return this;
  }

  eq(column: string, value: unknown) {
    this.state.filters.push({ type: "eq", column, value });
    return this;
  }

  neq(column: string, value: unknown) {
    this.state.filters.push({ type: "neq", column, value });
    return this;
  }

  or(expression: string) {
    this.state.filters.push({ type: "or", expression });
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.state.orderBy = { column, ascending: options?.ascending ?? true };
    return this;
  }

  limit(count: number) {
    this.state.limitCount = count;
    return this;
  }

  single() {
    this.state.single = true;
    return this;
  }

  then<TResult1 = { data: unknown; error: unknown }, TResult2 = never>(
    onfulfilled?: ((value: { data: unknown; error: unknown }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(executeQuery(this.state)).then(onfulfilled, onrejected);
  }
}

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function handleRpc(
  fn: string,
  args: Record<string, unknown>
): { data: unknown; error: null } {
  const store = getStore();

  switch (fn) {
    case "check_admin_status":
      return { data: true, error: null };

    case "check_entry_password": {
      const entryId = args.entry_id as string;
      const password = args.provided_password as string;
      const entry = store.entries.find((e) => e.id === entryId);
      return { data: entry?.password === password, error: null };
    }

    case "log_entry_access": {
      const log = {
        id: generateId(),
        entry_id: args.p_entry_id as string,
        accessed_by: (args.p_user_id as string) ?? null,
        user_display_name: (args.p_user_display_name as string) ?? "Unknown",
        accessed_at: new Date().toISOString(),
      };
      store.entry_access_logs = [log, ...store.entry_access_logs].slice(0, 100);
      saveStore(store);
      return { data: null, error: null };
    }

    case "track_entry_save": {
      const entryId = args.p_entry_id as string;
      const userId = args.p_user_id as string;
      const alreadySaved = store.entry_saves.some(
        (s) => s.entry_id === entryId && s.saved_by === userId
      );
      if (!alreadySaved) {
        store.entry_saves.push({
          id: generateId(),
          entry_id: entryId,
          saved_by: userId,
          saved_at: new Date().toISOString(),
        });
        store.entries = store.entries.map((e) =>
          e.id === entryId ? { ...e, save_count: e.save_count + 1 } : e
        );
        saveStore(store);
      }
      return { data: true, error: null };
    }

    default:
      return { data: null, error: null };
  }
}

const demoStorage = {
  from(bucket: string) {
    return {
      async upload(path: string, file: File, _options?: { upsert?: boolean }) {
        if (bucket !== "entry_attachments") {
          return { data: null, error: { message: "Unknown bucket" } };
        }
        try {
          const dataUrl = await fileToDataUrl(file);
          const store = getStore();
          store.fileBlobs[path] = dataUrl;
          saveStore(store);
          return { data: { path }, error: null };
        } catch {
          return { data: null, error: { message: "Upload failed" } };
        }
      },

      async remove(paths: string[]) {
        const store = getStore();
        for (const path of paths) {
          delete store.fileBlobs[path];
        }
        saveStore(store);
        return { data: null, error: null };
      },

      getPublicUrl(path: string) {
        const store = getStore();
        const url = store.fileBlobs[path] ?? "";
        return { data: { publicUrl: url } };
      },
    };
  },
};

type AuthCallback = (event: string, session: Session | null) => void;

const authListeners = new Set<AuthCallback>();

export const demoSupabase = {
  from(table: string) {
    return new DemoQueryBuilder(table);
  },

  rpc(fn: string, args: Record<string, unknown> = {}) {
    return Promise.resolve(handleRpc(fn, args));
  },

  storage: demoStorage,

  auth: {
    onAuthStateChange(callback: AuthCallback) {
      authListeners.add(callback);
      setTimeout(() => callback("SIGNED_IN", DEMO_SESSION), 0);

      return {
        data: {
          subscription: {
            unsubscribe: () => authListeners.delete(callback),
          },
        },
      };
    },

    getSession() {
      return Promise.resolve({ data: { session: DEMO_SESSION }, error: null });
    },

    async signOut() {
      authListeners.forEach((cb) => cb("SIGNED_OUT", null));
      return { error: null };
    },
  },
};

export { DEMO_USER, DEMO_SESSION };
