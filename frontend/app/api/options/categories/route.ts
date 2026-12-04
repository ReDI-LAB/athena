// Fetch categories from the backend.
export async function GET(request: Request) {
  try {
    const backendUrl = process.env.BACKEND_URL;

    if (!backendUrl) {
      throw new Error("BACKEND_URL is not configured");
    }

    const { searchParams } = new URL(request.url);
    const lang = searchParams.get("lang") ?? "en";

    // Validate the requested language.
    if (lang !== "en" && lang !== "de") {
      return Response.json({ error: "Unsupported language" }, { status: 400 });
    }

    const url = new URL("/options/categories", backendUrl);
    url.searchParams.set("lang", lang);

    const response = await fetch(url.toString(), {
      cache: "no-store",
    });

    if (!response.ok) {
      return Response.json(
        { error: "Could not load categories" },
        { status: response.status },
      );
    }

    const categories = await response.json();

    return Response.json(categories);
  } catch {
    return Response.json({ error: "Backend request failed" }, { status: 500 });
  }
}
