import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const targetWSHost = "pagssfdda.pages.dev";

function isGrpcRequest(req: Request): boolean {
  const contentType = req.headers.get("content-type") || "";
  return contentType.includes("application/grpc");
}

function isGrpcStreamingRequest(req: Request): boolean {
  const contentType = req.headers.get("content-type") || "";
  return isGrpcRequest(req) && (
    req.headers.get("grpc-encoding") !== null ||
    req.headers.get("te") === "trailers" ||
    contentType.includes("grpc+proto") ||
    contentType.includes("grpc-web")
  );
}

async function handleGrpcStreaming(req: Request, url: URL): Promise<Response> {
  console.log("Handling gRPC streaming request");
  
  try {
    url.host = targetWSHost;
    url.protocol = "https:";
    url.port = "443";
    
    const requestBody = req.body;

    const forwardHeaders = new Headers(req.headers);

    const response = await fetch(url.toString(), {
      method: req.method,
      headers: forwardHeaders,
      body: requestBody,
    });
    
    console.log(`gRPC response status: ${response.status}`);

    const responseHeaders = new Headers(response.headers);

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
    
  } catch (error) {
    console.error("gRPC streaming error:", error);
    return new Response("gRPC streaming error", { status: 500 });
  }
}

async function handleWebSocket(req: Request, url: URL): Promise<Response> {
  console.log("Handling WebSocket request");
  
  const socketPromse = [];
  const { socket: downstream, response } = Deno.upgradeWebSocket(req);
  
  downstream.addEventListener("open", () => {
    console.log('open----downstream-------');
  });
  
  url.host = targetWSHost;
  url.protocol = 'wss:';
  url.port = '443';
  
  const upstream = new WebSocket(url);
  socketPromse.push(new Promise((resolve) => upstream.addEventListener("open", resolve)));
  
  await Promise.all(socketPromse);
  console.log("Both WebSocket connections are open");
  
  downstream.addEventListener("message", (message: any) => {
    upstream.send(message.data);
  });
  
  downstream.addEventListener("error", (error: any) => {
    console.log("downstream error", error);
  });
  
  // Proxy messages from the upstream WebSocket connection to the downstream connection
  upstream.addEventListener("message", (message: any) => {
    downstream.send(message.data);
  });
  
  upstream.addEventListener('error', (e: any) => {
    console.log("upstream error", e);
  });
  
  return response;
}

async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const upgrade = req.headers.get("upgrade") || "";

  if (isGrpcStreamingRequest(req)) {
    return await handleGrpcStreaming(req, url);
  }

  if (upgrade.toLowerCase() === "websocket") {
    return await handleWebSocket(req, url);
  }

  url.host = targetWSHost;
  return await fetch(url, req);
}

serve(handler);
