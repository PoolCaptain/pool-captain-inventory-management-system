import { NextResponse } from "next/server";

import connectDB from "@/lib/inventory/mongodb";
import { requirePermission } from "@/lib/auth/authorization";

import Project from "@/models/inventory/Project";
import Client from "@/models/inventory/Client";

export async function GET(request) {
  try {
    const auth = await requirePermission("projects", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectDB();

    // Register referenced model
    void Client;

    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const client = searchParams.get("client") || "";
    const projectType = searchParams.get("projectType") || "";

    const filter = {};

    if (status && status !== "ALL") {
      filter.status = status;
    }

    if (client) {
      filter.client = client;
    }

    if (projectType && projectType !== "ALL") {
      filter.projectType = projectType;
    }

    if (search.trim()) {
      filter.$or = [
        { projectName: { $regex: search, $options: "i" } },
        { projectCode: { $regex: search, $options: "i" } },
        { siteAddress: { $regex: search, $options: "i" } },
        { city: { $regex: search, $options: "i" } },
      ];
    }

    const projects = await Project.find(filter)
      .populate("client", "name clientCode clientType phone email")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    console.error("GET PROJECTS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load projects.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const auth = await requirePermission("projects", "create");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectDB();

    const body = await request.json();

    const {
      projectName,
      client,
      projectType,
      siteContactPerson,
      siteContactNumber,
      siteAddress,
      city,
      startDate,
      expectedCompletionDate,
      actualCompletionDate,
      status,
      description,
      notes,
    } = body;

    if (!projectName || !projectName.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "Project name is required.",
        },
        { status: 400 }
      );
    }

    if (!client) {
      return NextResponse.json(
        {
          success: false,
          message: "Please select a client or company.",
        },
        { status: 400 }
      );
    }

    const existingClient = await Client.findById(client);

    if (!existingClient) {
      return NextResponse.json(
        {
          success: false,
          message: "Selected client or company does not exist.",
        },
        { status: 404 }
      );
    }

    const projectCode = `PC-PR-${Date.now()}`;

    const project = await Project.create({
      projectCode,
      projectName: projectName.trim(),
      client,
      projectType: projectType || "OTHER",
      siteContactPerson,
      siteContactNumber,
      siteAddress,
      city,
      startDate: startDate || null,
      expectedCompletionDate: expectedCompletionDate || null,
      actualCompletionDate: actualCompletionDate || null,
      status: status || "PLANNING",
      description,
      notes,
    });

    const populatedProject = await Project.findById(project._id)
      .populate("client", "name clientCode clientType phone email")
      .lean();

    return NextResponse.json(
      {
        success: true,
        message: "Project created successfully.",
        project: populatedProject,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("CREATE PROJECT ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create project.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}