import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";

// Check whether the user is authenticated.
export async function requireAuth() {
  const user = await getCurrentUser();

  if (!user) {
    return {
      authorized: false,
      user: null,
      response: NextResponse.json(
        {
          success: false,
          message: "Authentication required. Please log in.",
        },
        { status: 401 }
      ),
    };
  }

  // Users with temporary passwords must change them first.
  if (user.mustChangePassword === true) {
    return {
      authorized: false,
      user,
      response: NextResponse.json(
        {
          success: false,
          code: "PASSWORD_CHANGE_REQUIRED",
          message: "You must change your password before accessing this resource.",
        },
        { status: 403 }
      ),
    };
  }

  return {
    authorized: true,
    user,
    response: null,
  };
}

// Check whether the user has a specific permission.
export function hasPermission(user, resource, action) {
  if (!user || user.mustChangePassword === true) {
    return false;
  }

  if (user.isSuperAdmin === true) {
    return true;
  }

  const permissions = user.role?.permissions || [];

  return permissions.some((permission) => {
    const resourceMatches =
      permission.resource === "*" ||
      permission.resource === resource;

    const actionMatches =
      permission.actions?.includes("manage") ||
      permission.actions?.includes(action);

    return resourceMatches && actionMatches;
  });
}

// Require a specific permission.
export async function requirePermission(resource, action) {
  const auth = await requireAuth();

  if (!auth.authorized) {
    return auth;
  }

  if (!hasPermission(auth.user, resource, action)) {
    return {
      authorized: false,
      user: auth.user,
      response: NextResponse.json(
        {
          success: false,
          message: "You do not have permission to perform this action.",
        },
        { status: 403 }
      ),
    };
  }

  return {
    authorized: true,
    user: auth.user,
    response: null,
  };
}

// Require Super Admin access.
export async function requireSuperAdmin() {
  const auth = await requireAuth();

  if (!auth.authorized) {
    return auth;
  }

  if (!auth.user.isSuperAdmin) {
    return {
      authorized: false,
      user: auth.user,
      response: NextResponse.json(
        {
          success: false,
          message: "Super Admin access is required.",
        },
        { status: 403 }
      ),
    };
  }

  return {
    authorized: true,
    user: auth.user,
    response: null,
  };
}