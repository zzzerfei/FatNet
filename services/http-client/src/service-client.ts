export class ServiceClient {
  private readonly baseURL: string;
  private readonly token: string;
  private readonly timeout: number;

  constructor(options: { baseURL: string; token: string; timeout?: number }) {
    this.baseURL = options.baseURL.replace(/\/$/, "");
    this.token = options.token;
    this.timeout = options.timeout ?? 30000;
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    extraHeaders?: Record<string, string>,
    signal?: AbortSignal,
  ): Promise<T> {
    const url = `${this.baseURL}${path}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.token}`,
      ...extraHeaders,
    };

    if (body !== undefined && !extraHeaders?.["Accept"]) {
      headers["Content-Type"] = "application/json";
    }

    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => timeoutController.abort(), this.timeout);
    const combinedSignal = signal
      ? AbortSignal.any([timeoutController.signal, signal])
      : timeoutController.signal;

    try {
      const res = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: combinedSignal,
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(
          `ServiceClient ${method} ${path} failed: HTTP ${res.status}${text ? ` - ${text}` : ""}`,
        );
      }

      return res.json() as Promise<T>;
    } catch (err) {
      if (signal?.aborted) {
        throw new Error(`ServiceClient ${method} ${path} aborted by external signal`);
      }
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new Error(`ServiceClient ${method} ${path} timed out after ${this.timeout}ms`);
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async get<T>(path: string, signal?: AbortSignal): Promise<T> {
    return this.request<T>("GET", path, undefined, undefined, signal);
  }

  async post<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
    return this.request<T>("POST", path, body, undefined, signal);
  }

  async patch<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
    return this.request<T>("PATCH", path, body, undefined, signal);
  }

  async delete<T>(path: string, signal?: AbortSignal): Promise<T> {
    return this.request<T>("DELETE", path, undefined, undefined, signal);
  }

  async stream(path: string, body?: unknown, signal?: AbortSignal): Promise<ReadableStream<Uint8Array>> {
    const url = `${this.baseURL}${path}`;
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => timeoutController.abort(), this.timeout);
    const combinedSignal = signal
      ? AbortSignal.any([timeoutController.signal, signal])
      : timeoutController.signal;

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify(body),
        signal: combinedSignal,
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(
          `ServiceClient SSE ${path} failed: HTTP ${res.status}${text ? ` - ${text}` : ""}`,
        );
      }

      if (!res.body) {
        throw new Error(`ServiceClient SSE ${path}: response body is null`);
      }

      return res.body;
    } catch (err) {
      if (signal?.aborted) {
        throw new Error(`ServiceClient SSE ${path} aborted by external signal`);
      }
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new Error(`ServiceClient SSE ${path} timed out after ${this.timeout}ms`);
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}