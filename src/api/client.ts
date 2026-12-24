import { type Failure, failure, type LinkInput, type PageData, pageData } from "@shared/library.ts";

/** A request the server refused, or that never reached it. */
export class RequestFailed extends Error {
  /** Messages for single form fields. */
  readonly fields: NonNullable<Failure["fields"]>;

  constructor({ message, fields = {} }: Failure, options?: ErrorOptions) {
    super(message, options);
    this.fields = fields;
  }
}

async function request(method: string, path: string, body?: unknown): Promise<Response> {
  const response = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  }).catch((cause: unknown) => {
    const message = "This machine can't be reached. Check that it is running, or use another one.";
    throw new RequestFailed({ message }, { cause });
  });
  if (!response.ok) throw new RequestFailed(await readFailure(response));
  return response;
}

/** Something in between, such as a reverse proxy, may answer with a page of its own. */
async function readFailure(response: Response): Promise<Failure> {
  const text = await response.text();
  const isOurs = response.headers.get("Content-Type")?.startsWith("application/json");
  if (isOurs) return failure.parse(JSON.parse(text));
  return { message: `This machine can't be reached right now (error ${response.status}).` };
}

export async function fetchPage(): Promise<PageData> {
  const response = await request("GET", "/api/page");
  return pageData.parse(await response.json());
}

export async function logIn(password: string): Promise<void> {
  await request("POST", "/api/login", { password });
}

export async function logOut(): Promise<void> {
  await request("POST", "/api/logout");
}

export async function addLink(link: LinkInput): Promise<void> {
  await request("POST", "/api/links", link);
}

export async function changeLink(id: string, link: LinkInput): Promise<void> {
  await request("PUT", `/api/links/${id}`, link);
}

export async function removeLink(id: string): Promise<void> {
  await request("DELETE", `/api/links/${id}`);
}

export async function addScope(name: string): Promise<void> {
  await request("POST", "/api/scopes", { name });
}

export async function renameScope(id: string, name: string): Promise<void> {
  await request("PUT", `/api/scopes/${id}`, { name });
}

export async function removeScope(id: string): Promise<void> {
  await request("DELETE", `/api/scopes/${id}`);
}

export async function makeDefaultScope(id: string): Promise<void> {
  await request("PUT", "/api/default-scope", { id });
}
