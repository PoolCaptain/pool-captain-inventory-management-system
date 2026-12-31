import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/inventory/mongodb";
import { requirePermission } from "@/lib/auth/authorization";

import Project from "@/models/inventory/Project";
import Client from "@/models/inventory/Client";

export async function GET(request, { params }) {
  try {
    const auth = await requirePermission("projects", "view");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectDB();

    // Register referenced model
    void Client;

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid project ID." },
        { status: 400 }
      );
    }

    const project = await Project.findById(id)
      .populate("client", "name clientCode clientType phone email")
      .lean();

    if (!project) {
      return NextResponse.json(
        { success: false, message: "Project not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      project,
    });
  } catch (error) {
    console.error("GET PROJECT ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load project.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const auth = await requirePermission("projects", "edit");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid project ID." },
        { status: 400 }
      );
    }

    const body = await request.json();

    const allowedFields = [
      "projectName",
      "client",
      "projectType",
      "siteContactPerson",
      "siteContactNumber",
      "siteAddress",
      "city",
      "startDate",
      "expectedCompletionDate",
      "actualCompletionDate",
      "status",
      "description",
      "notes",
    ];

    const updateData = {};

    allowedFields.forEach((field) => {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    });

    if (
      updateData.projectName !== undefined &&
      !updateData.projectName.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Project name is required." },
        { status: 400 }
      );
    }

    if (updateData.client !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(updateData.client)) {
        return NextResponse.json(
          { success: false, message: "Invalid client selection." },
          { status: 400 }
        );
      }

      const existingClient = await Client.findById(updateData.client);

      if (!existingClient) {
        return NextResponse.json(
          { success: false, message: "Selected client does not exist." },
          { status: 404 }
        );
      }
    }

    if (updateData.projectName !== undefined) {
      updateData.projectName = updateData.projectName.trim();
    }

    const project = await Project.findByIdAndUpdate(
      id,
      { $set: updateData },
      {
        new: true,
        runValidators: true,
      }
    )
      .populate("client", "name clientCode clientType phone email")
      .lean();

    if (!project) {
      return NextResponse.json(
        { success: false, message: "Project not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Project updated successfully.",
      project,
    });
  } catch (error) {
    console.error("UPDATE PROJECT ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update project.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const auth = await requirePermission("projects", "delete");

    if (!auth.authorized) {
      return auth.response;
    }

    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid project ID." },
        { status: 400 }
      );
    }

    const project = await Project.findById(id);

    if (!project) {
      return NextResponse.json(
        { success: false, message: "Project not found." },
        { status: 404 }
      );
    }

    // Transaction relationship protection will be added separately.

    await Project.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: "Project deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE PROJECT ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to delete project.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}