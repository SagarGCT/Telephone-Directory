import type {
  DirectoryDocument,
  MyDetails,
  DirectoryNode,
  Extension,
  SessionUser,
  Suggestion,
} from "./types";

/**
 * Base path of the Telephone Directory backend (Frappe site telephone.localhost).
 *
 * The host shell proxies /api/telephone/<method> to /api/method/<method>
 * (frontend-iitb/vite.config.ts). Override with
 * window.__FRAMEWORK_CONFIG__.telephoneApiBaseUrl in other deployments.
 */
export const API_BASE: string =
  (typeof window !== "undefined" &&
    (window as any).__FRAMEWORK_CONFIG__?.telephoneApiBaseUrl) ||
  "/api/telephone";

const NS = "telephone_directory.api.v1";

/** Frappe needs this header on POSTs made with a session cookie. */
let csrfToken: string | undefined;

type Params = Record<string, string | number | undefined | null>;

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

function query(params?: Params): string {
  if (!params) return "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

/** Turn Frappe's error body into one readable sentence. */
async function readError(response: Response): Promise<ApiError> {
  let message = `Request failed (${response.status})`;
  try {
    const body = await response.json();
    if (body._server_messages) {
      const messages = JSON.parse(body._server_messages) as string[];
      message = messages
        .map((raw) => {
          try {
            return JSON.parse(raw).message as string;
          } catch {
            return raw;
          }
        })
        .join(" ")
        .replace(/<[^>]+>/g, "");
    } else if (body.message && typeof body.message === "string") {
      message = body.message;
    } else if (body.exc_type) {
      message = body.exc_type;
    }
  } catch {
    // keep the generic message
  }
  if (response.status === 403 && message.startsWith("Request failed")) {
    message = "Please log in to do this.";
  }
  return new ApiError(message, response.status);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.method === "POST") {
    headers["Content-Type"] = "application/json";
    if (csrfToken) headers["X-Frappe-CSRF-Token"] = csrfToken;
  }
  const response = await fetch(`${API_BASE}/${path}`, {
    credentials: "include",
    ...init,
    headers,
  });
  if (!response.ok) throw await readError(response);
  const body = await response.json();
  return body.message as T;
}

const get = <T>(method: string, params?: Params) => request<T>(`${NS}.${method}${query(params)}`);

const post = <T>(method: string, data: Record<string, unknown>) =>
  request<T>(`${NS}.${method}`, { method: "POST", body: JSON.stringify(data) });

/** URL for a file the browser should open or download itself. */
export const fileUrl = (method: string, params?: Params) => `${API_BASE}/${NS}.${method}${query(params)}`;

export const directoryService = {
  getTree: () => get<DirectoryNode[]>("get_tree"),
  getExtensions: (node: string) => get<Extension[]>("get_extensions", { node }),
  suggest: (term: string) => get<Suggestion[]>("suggest", { term }),
  search: (q: string) => get<Extension[]>("search", { q }),
  getExtension: (extn: string) => get<Extension>("get_extension", { extn }),
  listDocuments: () => get<DirectoryDocument[]>("list_documents"),
  getFeedbackTypes: () => get<string[]>("get_feedback_types"),

  submitFeedback: (data: {
    feedback_type: string;
    message: string;
    ref_node?: string;
    ref_extension?: string;
  }) => post<string>("submit_feedback", data),

  async getSessionUser(): Promise<SessionUser> {
    const user = await get<SessionUser>("get_session_user");
    csrfToken = user.csrf_token;
    return user;
  },

  async login(usr: string, pwd: string): Promise<SessionUser> {
    await request("login", { method: "POST", body: JSON.stringify({ usr, pwd }) });
    return this.getSessionUser();
  },

  async logout(): Promise<SessionUser> {
    await request("logout", { method: "POST", body: "{}" });
    return this.getSessionUser();
  },

  getMyDetails: () => get<MyDetails>("get_my_details"),

  /** values: field type -> value ("" removes it). Personal types only. */
  saveMyDetails: (extension: string, values: Record<string, string>) =>
    post<{ changed: string[]; details: MyDetails }>("save_my_details", { extension, values }),

  documentUrl: (title: string) => fileUrl("open_document", { title }),
  csvUrl: (node?: string, includeMobile = true) =>
    fileUrl("export_csv", { node, include_mobile: includeMobile ? 1 : 0 }),
  pdfUrl: (node?: string) => fileUrl("export_pdf", { node }),
  xlsxUrl: (node?: string) => fileUrl("export_xlsx", { node }),
  docxUrl: (node?: string) => fileUrl("export_docx", { node }),
};
