import { db as clientDb } from "@/lib/firebase";
import { adminDb, admin } from "@/lib/firebaseAdmin";
import { doc, getDoc } from "firebase/firestore";

export type TenantContext = {
  userId: string;
  companyId: string;
};

export class RequestContextError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function normalizeText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

async function resolveUserId(request: Request) {
  const bearerToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() || "";
  const headerUserId = request.headers.get("x-user-id")?.trim() || "";

  if (admin && typeof admin.auth === "function" && bearerToken) {
    try {
      const decoded = await admin.auth().verifyIdToken(bearerToken);
      if (decoded?.uid) {
        return decoded.uid;
      }
    } catch {
      throw new RequestContextError("Invalid authentication token", 401);
    }
  }

  if (headerUserId) {
    return headerUserId;
  }

  throw new RequestContextError("Missing authentication context", 401);
}

export async function resolveTenantContext(request: Request): Promise<TenantContext> {
  const userId = await resolveUserId(request);

  if (adminDb) {
    const userSnap = await adminDb.collection("users").doc(userId).get();
    if (!userSnap.exists) {
      throw new RequestContextError("User profile not found", 403);
    }

    const data = userSnap.data() as { companyId?: string | null };
    const companyId = normalizeText(data.companyId) || userId;
    return { userId, companyId };
  }

  if (!clientDb) {
    throw new RequestContextError("Firebase not initialized", 500);
  }

  const userRef = doc(clientDb, "users", userId);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) {
    throw new RequestContextError("User profile not found", 403);
  }

  const data = userSnap.data() as { companyId?: string | null };
  const companyId = normalizeText(data.companyId) || userId;
  return { userId, companyId };
}

export async function assertAssigneeInTenant(assigneeId: string, companyId: string) {
  if (adminDb) {
    const assigneeSnap = await adminDb.collection("users").doc(assigneeId).get();
    if (!assigneeSnap.exists) {
      throw new RequestContextError("Assigned user does not exist", 400);
    }

    const assigneeData = assigneeSnap.data() as { companyId?: string | null; fullName?: string | null; email?: string | null };
    const assigneeCompany = normalizeText(assigneeData.companyId) || assigneeId;
    if (assigneeCompany !== companyId) {
      throw new RequestContextError("Assigned user is not in your workspace", 403);
    }

    return {
      assignee: assigneeData.fullName?.trim() || assigneeData.email?.trim() || assigneeId,
      assigneeId,
    };
  }

  if (!clientDb) {
    throw new RequestContextError("Firebase not initialized", 500);
  }

  const assigneeRef = doc(clientDb, "users", assigneeId);
  const assigneeSnap = await getDoc(assigneeRef);
  if (!assigneeSnap.exists()) {
    throw new RequestContextError("Assigned user does not exist", 400);
  }

  const assigneeData = assigneeSnap.data() as { companyId?: string | null; fullName?: string | null; email?: string | null };
  const assigneeCompany = normalizeText(assigneeData.companyId) || assigneeId;
  if (assigneeCompany !== companyId) {
    throw new RequestContextError("Assigned user is not in your workspace", 403);
  }

  return {
    assignee: assigneeData.fullName?.trim() || assigneeData.email?.trim() || assigneeId,
    assigneeId,
  };
}
