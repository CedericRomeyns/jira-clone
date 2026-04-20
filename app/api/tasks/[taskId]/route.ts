import { NextResponse } from "next/server";
import { db as clientDb } from "@/lib/firebase";
import { adminDb, admin } from "@/lib/firebaseAdmin";
import { assertAssigneeInTenant, RequestContextError, resolveTenantContext } from "@/lib/request-context";
import { doc, getDoc, serverTimestamp, updateDoc } from "firebase/firestore";

type RouteParams = {
  params: Promise<{ taskId: string }>;
};

type TaskPatchBody = {
  title?: unknown;
  description?: unknown;
  assignee?: unknown;
  assigneeId?: unknown;
  dueDate?: unknown;
  status?: unknown;
  priority?: unknown;
  tags?: unknown;
  projectId?: unknown;
};

function normalizeText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeNullableText(value: unknown) {
  if (value == null) return null;
  const text = normalizeText(value);
  return text || null;
}

function normalizeTags(value: unknown) {
  if (!Array.isArray(value)) return [] as string[];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);
}

export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const tenant = await resolveTenantContext(_request);
    const { taskId } = await params;

    if (!taskId) {
      return NextResponse.json({ error: "Task ID is required" }, { status: 400 });
    }

    if (adminDb) {
      const snap = await adminDb.collection("tasks").doc(taskId).get();
      if (!snap.exists) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
      }
      const data = snap.data() as { companyId?: string | null };
      const companyId = normalizeText(data.companyId) || "";
      if (!companyId || companyId !== tenant.companyId) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
      }
      return NextResponse.json({ id: snap.id, ...(snap.data() as Record<string, unknown>) });
    }

    if (!clientDb) {
      return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    }

    const taskRef = doc(clientDb, "tasks", taskId);
    const snap = await getDoc(taskRef);
    if (!snap.exists()) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const data = snap.data() as { companyId?: string | null };
    const companyId = normalizeText(data.companyId) || "";
    if (!companyId || companyId !== tenant.companyId) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({ id: snap.id, ...snap.data() });
  } catch (err) {
    if (err instanceof RequestContextError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const tenant = await resolveTenantContext(request);
    const { taskId } = await params;
    const body = (await request.json()) as TaskPatchBody;

    if (!taskId) {
      return NextResponse.json({ error: "Task ID is required" }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};

    if ("title" in body) {
      const title = normalizeText(body.title);
      if (!title) {
        return NextResponse.json({ error: "Task title cannot be empty" }, { status: 400 });
      }
      updates.title = title;
    }

    if ("description" in body) {
      updates.description = normalizeNullableText(body.description);
    }

    if ("status" in body) {
      const status = normalizeText(body.status);
      if (!status) {
        return NextResponse.json({ error: "Task status cannot be empty" }, { status: 400 });
      }
      updates.status = status;
    }

    if ("priority" in body) {
      const priority = normalizeText(body.priority);
      if (!priority) {
        return NextResponse.json({ error: "Task priority cannot be empty" }, { status: 400 });
      }
      updates.priority = priority;
    }

    if ("dueDate" in body) {
      updates.dueDate = normalizeNullableText(body.dueDate);
    }

    if ("projectId" in body) {
      updates.projectId = normalizeNullableText(body.projectId);
    }

    if ("tags" in body) {
      updates.tags = normalizeTags(body.tags);
    }

    if ("assigneeId" in body) {
      const assigneeId = normalizeText(body.assigneeId);
      if (!assigneeId) {
        return NextResponse.json({ error: "assigneeId must reference an existing user" }, { status: 400 });
      } else {
        if (adminDb && admin) {
          const assignee = await assertAssigneeInTenant(assigneeId, tenant.companyId);
          updates.assigneeId = assignee.assigneeId;
          updates.assignee = assignee.assignee;
        } else {
          if (!clientDb) {
            return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
          }
          const assignee = await assertAssigneeInTenant(assigneeId, tenant.companyId);
          updates.assigneeId = assignee.assigneeId;
          updates.assignee = assignee.assignee;
        }
      }
    } else if ("assignee" in body) {
      return NextResponse.json({ error: "Use assigneeId to assign an existing user" }, { status: 400 });
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
    }

    if (adminDb && admin) {
      const taskRef = adminDb.collection("tasks").doc(taskId);
      const existing = await taskRef.get();
      if (!existing.exists) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
      }

      const existingData = existing.data() as { companyId?: string | null };
      const existingCompanyId = normalizeText(existingData.companyId) || "";
      if (!existingCompanyId || existingCompanyId !== tenant.companyId) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
      }

      await taskRef.update({
        ...updates,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      const updated = await taskRef.get();
      return NextResponse.json({ id: updated.id, ...(updated.data() as Record<string, unknown>) });
    }

    if (!clientDb) {
      return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    }

    const taskRef = doc(clientDb, "tasks", taskId);
    const existing = await getDoc(taskRef);
    if (!existing.exists()) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const existingData = existing.data() as { companyId?: string | null };
    const existingCompanyId = normalizeText(existingData.companyId) || "";
    if (!existingCompanyId || existingCompanyId !== tenant.companyId) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    await updateDoc(taskRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });

    const updated = await getDoc(taskRef);
    return NextResponse.json({ id: updated.id, ...updated.data() });
  } catch (err) {
    if (err instanceof RequestContextError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
