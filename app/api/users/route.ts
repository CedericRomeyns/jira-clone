import { NextResponse } from "next/server";
import { getDocs, collection } from "firebase/firestore";
import { db as clientDb } from "@/lib/firebase";
import { adminDb } from "@/lib/firebaseAdmin";

export async function GET() {
  try {
    if (adminDb) {
      const snap = await adminDb.collection("users").get();
      const users = snap.docs.map((doc: { id: string; data: () => Record<string, unknown> }) => ({
        id: doc.id,
        ...(doc.data() as Record<string, unknown>),
      }));
      return NextResponse.json(users);
    }

    if (!clientDb) {
      return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    }

    const snapshot = await getDocs(collection(clientDb, "users"));
    const users = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return NextResponse.json(users);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
