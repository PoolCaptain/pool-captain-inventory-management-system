import { NextResponse } from "next/server";

import connectInventoryDB from "@/lib/inventory/mongodb";
import Client from "@/models/inventory/Client";

import { requirePermission } from "@/lib/auth/authorization";

// GET: Fetch all clients
export async function GET(request) {
  try {
    const auth = await requirePermission("clients", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const clientType = searchParams.get("clientType") || "";

    const filter = {};

    if (search.trim()) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { clientCode: { $regex: search, $options: "i" } },
        { contactPerson: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { whatsapp: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    if (status) {
      filter.status = status.toUpperCase();
    }

    if (clientType) {
      filter.clientType = clientType.toUpperCase();
    }

    const clients = await Client.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      count: clients.length,
      clients,
    });
  } catch (error) {
    console.error("CLIENT GET ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch clients.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// POST: Create a new client
export async function POST(request) {
  try {
    const auth = await requirePermission("clients", "create");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectInventoryDB();

    const body = await request.json();

    if (!body.name || !body.name.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "Client or company name is required.",
        },
        { status: 400 }
      );
    }

    const clientData = {
      ...body,
      name: body.name.trim(),
      clientCode:
        body.clientCode?.trim().toUpperCase() ||
        `PC-CL-${Date.now()}`,
    };

    const existingClient = await Client.findOne({
      $or: [
        { clientCode: clientData.clientCode },
        ...(clientData.email
          ? [{ email: clientData.email.toLowerCase().trim() }]
          : []),
      ],
    });

    if (existingClient) {
      return NextResponse.json(
        {
          success: false,
          message: "A client with this code or email already exists.",
        },
        { status: 409 }
      );
    }

    const client = await Client.create(clientData);

    return NextResponse.json(
      {
        success: true,
        message: "Client created successfully.",
        client,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("CLIENT POST ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create client.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}