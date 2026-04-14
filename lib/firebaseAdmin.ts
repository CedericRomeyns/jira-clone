import admin from "firebase-admin";
import fs from "fs";

let adminDb: admin.firestore.Firestore | null = null;

function initAdmin() {
  if (admin.apps && admin.apps.length) {
    adminDb = admin.firestore();
    return adminDb;
  }

  let serviceAccount: undefined | null = null;

  try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT_BASE64) {
      const str = Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, "base64").toString("utf8");
      serviceAccount = JSON.parse(str);
    } else if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      try {
        serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
      } catch {
        console.error("Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON");
        serviceAccount = null;
      }
    } else if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH && fs.existsSync(process.env.FIREBASE_SERVICE_ACCOUNT_PATH)) {
      serviceAccount = JSON.parse(fs.readFileSync(process.env.FIREBASE_SERVICE_ACCOUNT_PATH, "utf8"));
    } else if (fs.existsSync("./serviceAccountKey.json")) {
      serviceAccount = JSON.parse(fs.readFileSync("./serviceAccountKey.json", "utf8"));
    }
  } catch (err) {
    // log parse errors to help debugging
    console.error("Error reading service account credentials:", err);
    serviceAccount = null;
  }

  if (serviceAccount) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    adminDb = admin.firestore();
    console.log("Firebase Admin initialized using service account");
  }
  else {
    console.log("Firebase Admin not initialized — no service account found; server will fall back to client SDK if available");
  }
  return adminDb;
}

const db = initAdmin();

export { admin, db as adminDb };
