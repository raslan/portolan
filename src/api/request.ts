import { type Failure, failure } from "@shared/library.ts";

/** A request the server refused, or that never reached it. */
export class RequestFailed extends Error {
  /** Messages for single form fields. */
  readonly fields: NonNullable<Failure["fields"]>;
  /** The links that would be lost, when that is why the server refused. */
  readonly replaces: Failure["replaces"];

  constructor({ message, fields = {}, replaces }: Failure, options?: ErrorOptions) {
    super(message, options);
    this.fields = fields;
    this.replaces = replaces;
  }
}

/** Sends a request with a JSON body, or with a file as it is. */
export async function request(method: string, path: string, body?: unknown): Promise<Response> {
  const isFile = body instanceof Blob;
  const response = await fetch(path, {
    method,
    headers: { "Content-Type": isFile ? body.type : "application/json" },
    ...(body !== undefined && { body: isFile ? body : JSON.stringify(body) }),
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
