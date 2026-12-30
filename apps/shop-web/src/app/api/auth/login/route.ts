import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { email: string; password: string };
  const apiUrl = process.env.SPG_API_INTERNAL_URL || "http://localhost:4000";
  const shopCode = process.env.SHOP_CODE || "SHOP-A";

  try {
    const resp = await fetch(`${apiUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: body.email, password: body.password }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      return NextResponse.json({ error: data.message || "Invalid email or password" }, { status: resp.status });
    }
    if (data.user?.role !== "CUSTOMER") {
      return NextResponse.json({ error: "Please sign in with a store Customer account." }, { status: 403 });
    }
    if (data.user?.merchantCode && data.user.merchantCode !== shopCode) {
      return NextResponse.json(
        { error: `This account belongs to ${data.user.merchantCode}, not ${shopCode}.` },
        { status: 403 }
      );
    }

    return NextResponse.json({
      accessToken: data.accessToken,
      user: data.user,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Unable to connect to authentication server" }, { status: 502 });
  }
}

