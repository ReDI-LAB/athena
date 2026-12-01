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
    const body = await request.json();

    // Forward the request to the backend email endpoint.
    const url = new URL("/email/send-summary", backendUrl);

    const response = await fetch(url.toString(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    // Return the backend response and status code.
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
