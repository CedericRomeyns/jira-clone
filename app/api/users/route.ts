import { NextResponse } from "next/server";
import { getDocs, collection, query, where } from "firebase/firestore";
import { db as clientDb } from "@/lib/firebase";
import { adminDb } from "@/lib/firebaseAdmin";
import { RequestContextError, resolveTenantContext } from "@/lib/request-context";

export async function GET(request: Request) {
  try {
    const tenant = await resolveTenantContext(request);

    if (adminDb) {
      const snap = await adminDb.collection("users").where("companyId", "==", tenant.companyId).get();
      const users = snap.docs.map((doc: { id: string; data: () => Record<string, unknown> }) => ({
        id: doc.id,
        ...(doc.data() as Record<string, unknown>),
      }));
      return NextResponse.json(users);
    }

    if (!clientDb) {
      return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    }

    const snapshot = await getDocs(query(collection(clientDb, "users"), where("companyId", "==", tenant.companyId)));
    const users = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return NextResponse.json(users);
  } catch (err) {
    if (err instanceof RequestContextError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
