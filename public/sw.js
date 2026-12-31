const GPS_SYNC_TAG = "gps-sync";
const QUEUE_KEY = "gateops_gps_queue";

async function getQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function setQueue(queue) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {}
}

async function sendGps(location) {
  try {
    const response = await fetch("/api/gps/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(location),
    });
    return response.ok;
  } catch {
    return false;
  }
}

self.addEventListener("sync", event => {
  if (event.tag === GPS_SYNC_TAG) {
    event.waitUntil(
      (async () => {
        const queue = await getQueue();
        if (queue.length === 0) return;
        const remaining = [];
        for (const item of queue) {
          const ok = await sendGps(item);
          if (!ok) remaining.push(item);
        }
        await setQueue(remaining);
      })()
    );
  }
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});
