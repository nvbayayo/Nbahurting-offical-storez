
import type { Handler } from "@netlify/functions";

const API_BASE = "https://server.lianastore.in/api/v1";

export const handler: Handler = async (event) => {
  if (event.httpMethod !== "GET") {
    return {
      statusCode: 405,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        success: false,
        message: "Method not allowed",
      }),
    };
  }

  const apiKey = process.env.SUPPLIER_API_KEY;

  if (!apiKey) {
    return {
      statusCode: 503,
      body: JSON.stringify({
        success: false,
        message: "Supplier API key is not configured.",
      }),
    };
  }

  const game = event.queryStringParameters?.game?.trim();
  const search = event.queryStringParameters?.search?.trim() || "";

  if (!game) {
    return {
      statusCode: 400,
      body: JSON.stringify({
        success: false,
        message: "Game slug is required.",
      }),
    };
  }

  try {
    const url = new URL(`${API_BASE}/products`);
    url.searchParams.set("game", game);

    if (search) {
      url.searchParams.set("search", search);
    }

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "X-API-Key": apiKey,
        Accept: "application/json",
      },
    });

    const raw = await response.text();

    let data: unknown;

    try {
      data = JSON.parse(raw);
    } catch {
      data = { message: "Supplier returned an invalid response." };
    }

    if (!response.ok) {
      return {
        statusCode: response.status,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          success: false,
          message: "Could not retrieve supplier products.",
        }),
      };
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=60",
      },
      body: JSON.stringify({
        success: true,
        products: data,
      }),
    };
  } catch {
    return {
      statusCode: 502,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        success: false,
        message: "Unable to connect to Liana Official.",
      }),
    };
  }
};
