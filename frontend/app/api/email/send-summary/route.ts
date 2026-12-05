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
      !["electronics", "textiles"].includes(body.category) ||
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
    // Validate estimation values.
    if (
      !Number.isFinite(body.estimated_cost_min) ||
      !Number.isFinite(body.estimated_cost_max) ||
      !Number.isFinite(body.co2_savings_kg) ||
      body.estimated_cost_min < 0 ||
      body.estimated_cost_max < body.estimated_cost_min ||
      body.co2_savings_kg < 0
    ) {
      return Response.json(
        { error: "Invalid estimation values" },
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
        estimated_cost_min: body.estimated_cost_min,
        estimated_cost_max: body.estimated_cost_max,
        co2_savings_kg: body.co2_savings_kg,
        recommended_locations: body.recommended_locations,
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
