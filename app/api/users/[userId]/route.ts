import { NextResponse } from "next/server";
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db as clientDb } from "@/lib/firebase";
import { adminDb, admin } from "@/lib/firebaseAdmin";

type RouteParams = {
  params: Promise<{ userId: string }>;
};

function normalizeName(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const { userId } = await params;
    const body = await request.json();
    const fullName = normalizeName(body.fullName);

    if (!userId || !fullName) {
      return NextResponse.json({ error: "User ID and fullName are required" }, { status: 400 });
    }

    if (adminDb && admin) {
      const userRef = adminDb.collection("users").doc(userId);
      const snapshot = await userRef.get();

      if (snapshot.exists) {
        const existing = snapshot.data() as { fullName?: string | null };
        if (existing.fullName?.trim()) {
          return NextResponse.json({ error: "Name can only be set once" }, { status: 409 });
        }

        await userRef.update({
          fullName,
          nameLocked: true,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      } else {
        await userRef.set({
          uid: userId,
          fullName,
          nameLocked: true,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        }, { merge: true });
      }

      return NextResponse.json({ id: userId, fullName, nameLocked: true });
    }

    if (!clientDb) {
      return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    }

    const userRef = doc(clientDb, "users", userId);
    const snapshot = await getDoc(userRef);

    if (snapshot.exists()) {
      const existing = snapshot.data() as { fullName?: string | null };
      if (existing.fullName?.trim()) {
        return NextResponse.json({ error: "Name can only be set once" }, { status: 409 });
      }

      await updateDoc(userRef, {
        fullName,
        nameLocked: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(userRef, {
        uid: userId,
        fullName,
        nameLocked: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }, { merge: true });
    }

    return NextResponse.json({ id: userId, fullName, nameLocked: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}