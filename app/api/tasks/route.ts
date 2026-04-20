import { NextResponse } from "next/server";
import { db as clientDb } from "@/lib/firebase";
import { adminDb, admin } from "@/lib/firebaseAdmin";
import { assertAssigneeInTenant, RequestContextError, resolveTenantContext } from "@/lib/request-context";
import { collection, addDoc, doc, getDoc, getDocs, query, where, serverTimestamp } from "firebase/firestore";

export async function GET(request: Request) {
  try {
    const tenant = await resolveTenantContext(request);
    const url = new URL(request.url);
    const projectId = url.searchParams.get("projectId");

    if (adminDb) {
      let snap;
      if (projectId) {
        snap = await adminDb.collection("tasks").where("companyId", "==", tenant.companyId).where("projectId", "==", projectId).get();
      } else {
        snap = await adminDb.collection("tasks").where("companyId", "==", tenant.companyId).get();
      }
      const tasks = snap.docs.map((d: { id: string; data: () => Record<string, unknown> }) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
      return NextResponse.json(tasks);
    }

    if (!clientDb) {
      return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    }

    if (projectId) {
      const q = query(collection(clientDb, "tasks"), where("companyId", "==", tenant.companyId), where("projectId", "==", projectId));
      const snapshot = await getDocs(q);
      const tasks = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      return NextResponse.json(tasks);
    }

    const snapshot = await getDocs(query(collection(clientDb, "tasks"), where("companyId", "==", tenant.companyId)));
    const tasks = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return NextResponse.json(tasks);
  } catch (err) {
    if (err instanceof RequestContextError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const tenant = await resolveTenantContext(request);
    const body = await request.json();
    const { title, description, assigneeId, dueDate, status, priority, tags, projectId } = body;

    if (!title || !assigneeId) {
      return NextResponse.json({ error: "Missing required fields: title and assigneeId are required" }, { status: 400 });
    }

    const assignee = await assertAssigneeInTenant(String(assigneeId), tenant.companyId);

    if (adminDb && admin) {
      const docRef = await adminDb.collection("tasks").add({
        title,
        description: description ?? null,
        assignee: assignee.assignee,
        assigneeId: assignee.assigneeId,
        dueDate: dueDate ?? null,
        status,
        priority,
        tags: tags ?? [],
        projectId: projectId ?? null,
        companyId: tenant.companyId,
        createdBy: tenant.userId,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      return NextResponse.json({ id: docRef.id });
    }

    if (!clientDb) {
      return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    }

    const docRef = await addDoc(collection(clientDb, "tasks"), {
      title,
      description: description ?? null,
      assignee: assignee.assignee,
      assigneeId: assignee.assigneeId,
      dueDate: dueDate ?? null,
      status,
      priority,
      tags: tags ?? [],
      projectId: projectId ?? null,
      companyId: tenant.companyId,
      createdBy: tenant.userId,
      createdAt: serverTimestamp(),
    });

    return NextResponse.json({ id: docRef.id });
  } catch (err) {
    if (err instanceof RequestContextError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
