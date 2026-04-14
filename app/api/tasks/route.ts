import { NextResponse } from "next/server";
import { db as clientDb } from "@/lib/firebase";
import { adminDb, admin } from "@/lib/firebaseAdmin";
import { collection, addDoc, doc, getDoc, getDocs, query, where, serverTimestamp } from "firebase/firestore";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const projectId = url.searchParams.get("projectId");

    if (adminDb) {
      let snap;
      if (projectId) {
        snap = await adminDb.collection("tasks").where("projectId", "==", projectId).get();
      } else {
        snap = await adminDb.collection("tasks").get();
      }
      const tasks = snap.docs.map((d: { id: string; data: () => Record<string, unknown> }) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
      return NextResponse.json(tasks);
    }

    if (!clientDb) {
      return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    }

    if (projectId) {
      const q = query(collection(clientDb, "tasks"), where("projectId", "==", projectId));
      const snapshot = await getDocs(q);
      const tasks = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      return NextResponse.json(tasks);
    }

    const snapshot = await getDocs(collection(clientDb, "tasks"));
    const tasks = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return NextResponse.json(tasks);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { title, description, assigneeId, dueDate, status, priority, tags, projectId } = body;

    if (!title || !assigneeId) {
      return NextResponse.json({ error: "Missing required fields: title and assigneeId are required" }, { status: 400 });
    }

    if (adminDb && admin) {
      const assigneeSnap = await adminDb.collection("users").doc(String(assigneeId)).get();
      if (!assigneeSnap.exists) {
        return NextResponse.json({ error: "Assigned user does not exist" }, { status: 400 });
      }

      const assigneeData = assigneeSnap.data() as {
        fullName?: string | null;
        email?: string | null;
      };
      const resolvedAssignee = assigneeData.fullName?.trim() || assigneeData.email?.trim() || String(assigneeId);

      const docRef = await adminDb.collection("tasks").add({
        title,
        description: description ?? null,
        assignee: resolvedAssignee,
        assigneeId: String(assigneeId),
        dueDate: dueDate ?? null,
        status,
        priority,
        tags: tags ?? [],
        projectId: projectId ?? null,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      return NextResponse.json({ id: docRef.id });
    }

    if (!clientDb) {
      return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    }

    const assigneeSnap = await getDoc(doc(clientDb, "users", String(assigneeId)));
    if (!assigneeSnap.exists()) {
      return NextResponse.json({ error: "Assigned user does not exist" }, { status: 400 });
    }

    const assigneeData = assigneeSnap.data() as {
      fullName?: string | null;
      email?: string | null;
    };
    const resolvedAssignee = assigneeData.fullName?.trim() || assigneeData.email?.trim() || String(assigneeId);

    const docRef = await addDoc(collection(clientDb, "tasks"), {
      title,
      description: description ?? null,
      assignee: resolvedAssignee,
      assigneeId: String(assigneeId),
      dueDate: dueDate ?? null,
      status,
      priority,
      tags: tags ?? [],
      projectId: projectId ?? null,
      createdAt: serverTimestamp(),
    });

    return NextResponse.json({ id: docRef.id });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
