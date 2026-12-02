const apiInternalUrl = new URL(
  process.env.API_INTERNAL_URL ?? "http://127.0.0.1:8000"
);

const hopByHopRequestHeaders = [
  "connection",
  "content-length",
  "host",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "accept-encoding"
];

const hopByHopResponseHeaders = [
  "connection",
  "content-encoding",
  "content-length",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade"
];

async function proxyApiRequest(request: Request): Promise<Response> {
  const incomingUrl = new URL(request.url);
  const apiPath = incomingUrl.pathname.slice("/api".length) || "/";
  const upstreamUrl = new URL(`${apiPath}${incomingUrl.search}`, apiInternalUrl);
  const headers = new Headers(request.headers);

  for (const header of hopByHopRequestHeaders) {
    headers.delete(header);
  }

  const body = ["GET", "HEAD"].includes(request.method)
    ? undefined
    : await request.arrayBuffer();

  try {
    const upstreamResponse = await fetch(upstreamUrl, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: request.signal
    });

    const responseHeaders = new Headers(upstreamResponse.headers);
    for (const header of hopByHopResponseHeaders) {
      responseHeaders.delete(header);
    }

    const location = responseHeaders.get("location");
    if (location) {
      const redirectUrl = new URL(location, upstreamUrl);
      if (redirectUrl.origin === apiInternalUrl.origin) {
        const publicPath = redirectUrl.pathname.startsWith("/api/")
          ? redirectUrl.pathname
          : `/api${redirectUrl.pathname}`;
        responseHeaders.set(
          "location",
          `${publicPath}${redirectUrl.search}${redirectUrl.hash}`
        );
      }
    }

    const responseBody = [204, 205, 304].includes(upstreamResponse.status)
      ? null
      : upstreamResponse.body;

    return new Response(responseBody, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: responseHeaders
    });
  } catch (error) {
    console.error("FastAPI proxy request failed", error);
    return new Response("Bad Gateway", { status: 502 });
  }
}

export const GET = proxyApiRequest;
export const HEAD = proxyApiRequest;
export const POST = proxyApiRequest;
export const PUT = proxyApiRequest;
export const PATCH = proxyApiRequest;
export const DELETE = proxyApiRequest;
export const OPTIONS = proxyApiRequest;
