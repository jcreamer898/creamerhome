import type { Route } from "./+types/api.hue-events";
import { listHueRooms } from "~/connectors/hue/client.server";

const encoder = new TextEncoder();

export async function loader({ request }: Route.LoaderArgs) {
  const stream = new ReadableStream({
    start(controller) {
      const pushRooms = async () => {
        try {
          const rooms = await listHueRooms();
          controller.enqueue(
            encoder.encode(`event: rooms\ndata: ${JSON.stringify(rooms)}\n\n`),
          );
        } catch {
          controller.enqueue(encoder.encode("event: rooms\ndata: []\n\n"));
        }
      };

      void pushRooms();
      const timer = setInterval(() => {
        void pushRooms();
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
