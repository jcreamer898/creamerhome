import type { Route } from "./+types/api.hue-events";
import { listHueLights } from "~/connectors/hue/client.server";

const encoder = new TextEncoder();

export async function loader({ request }: Route.LoaderArgs) {
  const stream = new ReadableStream({
    start(controller) {
      const pushLights = async () => {
        try {
          const lights = await listHueLights();
          controller.enqueue(encoder.encode(`event: lights\ndata: ${JSON.stringify(lights)}\n\n`));
        } catch {
          controller.enqueue(encoder.encode("event: lights\ndata: []\n\n"));
        }
      };

      void pushLights();
      const timer = setInterval(() => {
        void pushLights();
      }, 5000);

      request.signal.addEventListener("abort", () => {
        clearInterval(timer);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
