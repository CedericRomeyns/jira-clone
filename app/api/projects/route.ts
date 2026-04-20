import { NextResponse } from "next/server";
import { db as clientDb } from "@/lib/firebase";
import { adminDb, admin } from "@/lib/firebaseAdmin";
import { RequestContextError, resolveTenantContext } from "@/lib/request-context";
import { collection, addDoc, getDocs, query, serverTimestamp, where } from "firebase/firestore";

export async function GET(request: Request) {
  try {
    const tenant = await resolveTenantContext(request);

    if (adminDb) {
      const snap = await adminDb.collection("projects").where("companyId", "==", tenant.companyId).get();
      const projects = snap.docs.map((d: { id: string; data: () => Record<string, unknown> }) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
      return NextResponse.json(projects);
    }

    if (!clientDb) {
      return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    }

    const snapshot = await getDocs(query(collection(clientDb, "projects"), where("companyId", "==", tenant.companyId)));
    const projects = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return NextResponse.json(projects);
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
    const { name, description, githubRepo } = body;

    if (!name) {
      return NextResponse.json({ error: "Missing project name" }, { status: 400 });
    }

    if (adminDb && admin) {
      const docRef = await adminDb.collection("projects").add({
        name,
        description: description ?? null,
        githubRepo: githubRepo ?? null,
        companyId: tenant.companyId,
        createdBy: tenant.userId,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      return NextResponse.json({ id: docRef.id });
    }

    if (!clientDb) {
      return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    }

    const docRef = await addDoc(collection(clientDb, "projects"), {
      name,
      description: description ?? null,
      githubRepo: githubRepo ?? null,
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
