export async function POST(request: Request) {
  try {
    const backendUrl = process.env.BACKEND_URL;

    if (!backendUrl) {
      return Response.json(
        { error: "Backend URL is not configured" },
        { status: 500 },
      );
    }

    // Read the email request from the frontend.
    let body;

    try {
      body = await request.json();
    } catch {
      return Response.json(
        { error: "Invalid JSON request body" },
        { status: 400 },
      );
    }
    // Validate the recipient email on the server.
    if (
      !body ||
      typeof body.recipient_email !== "string" ||
      body.recipient_email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.recipient_email.trim())
    ) {
      return Response.json({ error: "Invalid email address" }, { status: 400 });
    }
    // Restrict email recipients during the testing phase.
    const allowedRecipient = process.env.ALLOWED_EMAIL_RECIPIENT;

    if (!allowedRecipient) {
      return Response.json(
        { error: "Email recipient is not configured" },
        { status: 503 },
      );
    }

    if (
      body.recipient_email.trim().toLowerCase() !==
      allowedRecipient.trim().toLowerCase()
    ) {
      return Response.json(
        { error: "Email recipient is not allowed" },
        { status: 403 },
      );
    }
    // Validate repair information.
    if (
      typeof body.category !== "string" ||
      !body.category.trim() ||
      body.category.length > 100 ||
      typeof body.product_type !== "string" ||
      !body.product_type.trim() ||
      body.product_type.length > 100 ||
      typeof body.repair_type !== "string" ||
      !body.repair_type.trim() ||
      body.repair_type.length > 100
    ) {
      return Response.json(
        { error: "Invalid repair information" },
        { status: 400 },
      );
    }

    // Validate selected repair shop IDs.
    if (
      !Array.isArray(body.location_ids) ||
      body.location_ids.length === 0 ||
      body.location_ids.length > 10 ||
      !body.location_ids.every(
        (id: number) => Number.isSafeInteger(id) && id > 0,
      )
    ) {
      return Response.json(
        { error: "Please select between 1 and 10 valid repair shops" },
        { status: 400 },
      );
    }
    // Forward the request to the backend email endpoint.
    const url = new URL("/email/send-summary", backendUrl);

    const response = await fetch(url.toString(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        recipient_email: body.recipient_email.trim(),
        category: body.category,
        product_type: body.product_type,
        repair_type: body.repair_type,
        district: body.district,
        location_ids: body.location_ids,
      }),
      cache: "no-store",
    });

    // Preserve the backend status even if the response is not JSON.
    if (!response.ok) {
      return Response.json(
        { error: "Backend returned an error" },
        { status: response.status },
      );
    }

    const result = await response.json();

    return Response.json(result, {
      status: response.status,
    });
  } catch {
    return Response.json(
      { error: "Could not send repair summary" },
      { status: 500 },
    );
  }
}
