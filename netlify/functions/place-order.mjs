
import { getStore } from "@netlify/blobs";
import { randomUUID, timingSafeEqual } from "node:crypto";

const store = getStore("nbahurting-official-orders");

const json = (statusCode, data) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  },
  body: JSON.stringify(data),
});

function getHeader(event, name) {
  const key = Object.keys(event.headers || {}).find(
    (header) => header.toLowerCase() === name.toLowerCase()
  );
  return key ? event.headers[key] : "";
}

function isAdmin(event) {
  const expected = process.env.ADMIN_API_TOKEN || "";
  const received = getHeader(event, "x-admin-token");

  if (!expected || !received) return false;

  const a = Buffer.from(expected);
  const b = Buffer.from(received);

  return a.length === b.length && timingSafeEqual(a, b);
}

async function createOrder(body) {
  const {
    game,
    packageName,
    price,
    playerId,
    serverId = "",
    customer,
    utr,
  } = body;

  if (
    !game ||
    !packageName ||
    !playerId ||
    !customer ||
    !utr ||
    !Number.isFinite(Number(price)) ||
    Number(price) <= 0
  ) {
    return json(400, {
      success: false,
      message: "Please provide all required order details.",
    });
  }

  const id = `NBA-${randomUUID().slice(0, 8).toUpperCase()}`;

  const order = {
    id,
    game: String(game),
    packageName: String(packageName),
    price: Number(price),
    playerId: String(playerId),
    serverId: String(serverId),
    customer: String(customer),
    utr: String(utr),
    status: "Payment review",
    createdAt: new Date().toISOString(),
    updatedAt: null,
  };

  await store.set(`orders/${id}`, JSON.stringify(order));

  return json(201, {
    success: true,
    message: "Order submitted successfully.",
    order,
  });
}

async function listOrders() {
  const result = await store.list({ prefix: "orders/" });
  const orders = [];

  for (const item of result.blobs || []) {
    const value = await store.get(item.key, { type: "json" });
    if (value) orders.push(value);
  }

  orders.sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  return json(200, { success: true, orders });
}

async function updateOrder(body) {
  const { orderId, status } = body;

  const allowed = [
    "Payment review",
    "Approved",
    "Rejected",
    "Delivered",
  ];

  if (!orderId || !allowed.includes(status)) {
    return json(400, {
      success: false,
      message: "Invalid order ID or status.",
    });
  }

  const key = `orders/${orderId}`;
  const order = await store.get(key, { type: "json" });

  if (!order) {
    return json(404, {
      success: false,
      message: "Order not found.",
    });
  }

  order.status = status;
  order.updatedAt = new Date().toISOString();

  await store.set(key, JSON.stringify(order));

  return json(200, {
    success: true,
    message: "Order status updated.",
    order,
  });
}

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return json(405, {
      success: false,
      message: "Method not allowed.",
    });
  }

  let body;

  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return json(400, {
      success: false,
      message: "Invalid JSON request.",
    });
  }

  const action = body.action || "create";

  try {
    // Public customer order submission
    if (action === "create") {
      return await createOrder(body);
    }

    // All admin actions require the secret token
    if (!isAdmin(event)) {
      return json(401, {
        success: false,
        message: "Invalid admin token.",
      });
    }

    if (action === "list") {
      return await listOrders();
    }

    if (action === "update") {
      return await updateOrder(body);
    }

    return json(400, {
      success: false,
      message: "Unknown action.",
    });
  } catch (error) {
    console.error("Order function error:", error);

    return json(500, {
      success: false,
      message: "Server error. Please check Netlify function logs.",
    });
  }
}
