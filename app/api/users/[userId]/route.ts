import { NextResponse } from "next/server";
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db as clientDb } from "@/lib/firebase";
import { adminDb, admin } from "@/lib/firebaseAdmin";
import { RequestContextError, resolveTenantContext } from "@/lib/request-context";

type RouteParams = {
  params: Promise<{ userId: string }>;
};

function normalizeName(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeCompanyId(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const tenant = await resolveTenantContext(request);
    const { userId } = await params;
    const body = await request.json();
    const fullName = "fullName" in body ? normalizeName(body.fullName) : "";
    const hasFullName = "fullName" in body;
    const companyId = "companyId" in body ? normalizeCompanyId(body.companyId) : "";
    const hasCompanyId = "companyId" in body;

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    if (tenant.userId !== userId) {
      return NextResponse.json({ error: "You can only update your own profile" }, { status: 403 });
    }

    if (!hasFullName && !hasCompanyId) {
      return NextResponse.json({ error: "No valid fields provided" }, { status: 400 });
    }

    if (hasFullName && !fullName) {
      return NextResponse.json({ error: "fullName cannot be empty" }, { status: 400 });
    }

    if (hasCompanyId && !companyId) {
      return NextResponse.json({ error: "companyId cannot be empty" }, { status: 400 });
    }

    if (adminDb && admin) {
      const userRef = adminDb.collection("users").doc(userId);
      const snapshot = await userRef.get();
      const payload: Record<string, unknown> = {
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      if (hasFullName) {
        if (snapshot.exists) {
          const existing = snapshot.data() as { fullName?: string | null };
          if (existing.fullName?.trim()) {
            return NextResponse.json({ error: "Name can only be set once" }, { status: 409 });
          }
        }

        payload.fullName = fullName;
        payload.nameLocked = true;
      }

      if (hasCompanyId) {
        payload.companyId = companyId;
      }

      if (snapshot.exists) {
        await userRef.update(payload);
      } else {
        await userRef.set({
          uid: userId,
          email: null,
          companyId: hasCompanyId ? companyId : tenant.companyId,
          ...payload,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        }, { merge: true });
      }

      const updated = await userRef.get();
      return NextResponse.json({ id: userId, ...(updated.data() as Record<string, unknown>) });
    }

    if (!clientDb) {
      return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    }

    const userRef = doc(clientDb, "users", userId);
    const snapshot = await getDoc(userRef);
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    if (hasFullName) {
      if (snapshot.exists()) {
        const existing = snapshot.data() as { fullName?: string | null };
        if (existing.fullName?.trim()) {
          return NextResponse.json({ error: "Name can only be set once" }, { status: 409 });
        }
      }

      payload.fullName = fullName;
      payload.nameLocked = true;
    }

    if (hasCompanyId) {
      payload.companyId = companyId;
    }

    if (snapshot.exists()) {
      await updateDoc(userRef, payload);
    } else {
      await setDoc(userRef, {
        uid: userId,
        email: null,
        companyId: hasCompanyId ? companyId : tenant.companyId,
        ...payload,
        createdAt: serverTimestamp(),
      }, { merge: true });
    }

    const updated = await getDoc(userRef);
    return NextResponse.json({ id: userId, ...updated.data() });
  } catch (err) {
    if (err instanceof RequestContextError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}