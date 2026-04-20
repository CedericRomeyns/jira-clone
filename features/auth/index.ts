import {
	createUserWithEmailAndPassword,
	GoogleAuthProvider,
	onAuthStateChanged,
	signInWithPopup,
	signInWithEmailAndPassword,
	signOut,
	type User,
} from "firebase/auth";
import type { Auth } from "firebase/auth";
import type { Firestore } from "firebase/firestore";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

function ensureInitialized() {
	if (!auth || !db) {
		throw new Error(
			"Firebase not initialized. Ensure NEXT_PUBLIC_FIREBASE_* env vars are set and the app is running on the client.",
		);
	}
}

function toAuthMessage(error: unknown) {
	const code =
		typeof error === "object" &&
		error !== null &&
		"code" in error &&
		typeof error.code === "string"
			? error.code
			: null;

	switch (code) {
		case "auth/invalid-email":
			return "Please enter a valid email address.";
		case "auth/user-not-found":
		case "auth/wrong-password":
			return "Invalid email or password.";
		case "auth/email-already-in-use":
			return "An account with this email already exists.";
		case "auth/weak-password":
			return "Password must be at least 6 characters long.";
		case "auth/too-many-requests":
			return "Too many attempts. Please try again later.";
		case "auth/popup-closed-by-user":
			return "Sign-in popup was closed before completing.";
		case "auth/account-exists-with-different-credential":
			return "An account already exists with a different sign-in method.";
		default:
			return error instanceof Error ? error.message : "Authentication failed.";
	}
}

async function upsertUserProfile(user: User, fullName?: string | null) {
	const userRef = doc(db as Firestore, "users", user.uid);
	const existing = await getDoc(userRef);
	const existingData = existing.exists()
		? (existing.data() as { fullName?: string | null; nameLocked?: boolean; companyId?: string | null })
		: null;
	const savedFullName = existingData?.fullName?.trim();
	const savedCompanyId = existingData?.companyId?.trim();
	let resolvedFullName: string | null;

	if (savedFullName || existingData?.nameLocked) {
		resolvedFullName = savedFullName || null;
	} else {
		resolvedFullName = fullName?.trim() || user.displayName || null;
	}

	await setDoc(
		userRef,
		{
			uid: user.uid,
			companyId: savedCompanyId || user.uid,
			email: user.email,
			fullName: resolvedFullName,
			avatarUrl: user.photoURL || null,
			provider: user.providerData?.[0]?.providerId || "password",
			updatedAt: serverTimestamp(),
			createdAt: serverTimestamp(),
		},
		{ merge: true },
	);
}

export async function registerWithEmail(email: string, password: string, fullName?: string) {
	try {
	ensureInitialized();
	const credential = await createUserWithEmailAndPassword(auth as Auth, email, password);
		await upsertUserProfile(credential.user, fullName);

		return credential.user;
	} catch (error) {
		throw new Error(toAuthMessage(error));
	}
}

export async function loginWithEmail(email: string, password: string) {
	try {
		ensureInitialized();
		const credential = await signInWithEmailAndPassword(auth as Auth, email, password);
		return credential.user;
	} catch (error) {
		throw new Error(toAuthMessage(error));
	}
}

export async function signInWithGoogle() {
	try {
		ensureInitialized();
		const provider = new GoogleAuthProvider();
		provider.setCustomParameters({ prompt: "select_account" });

		const credential = await signInWithPopup(auth as Auth, provider);
		await upsertUserProfile(credential.user, credential.user.displayName);
		return credential.user;
	} catch (error) {
		throw new Error(toAuthMessage(error));
	}
}

export async function logoutUser() {
	ensureInitialized();
	await signOut(auth as Auth);
}

export function subscribeToAuthState(callback: (user: User | null) => void) {
	if (!auth) {
		if (typeof window !== "undefined") {
			setTimeout(() => callback(null), 0);
		}
		return () => {};
	}

	return onAuthStateChanged(auth, callback);
}

