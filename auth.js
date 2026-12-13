// PageantRize — Google sign-in and cloud sync (Firebase Auth + Firestore).
// Loads only when window.PR_FIREBASE is set. Progress stays on the phone first; when signed in,
// it is also saved to users/{uid} so it follows her to any device.
const cfg = window.PR_FIREBASE;
const SDK = "https://www.gstatic.com/firebasejs/10.12.2";

const ui = {
  set(state, user){ window.dispatchEvent(new CustomEvent("pr-auth", { detail:{ state, user } })); }
};

if (!cfg) {
  ui.set("off", null);
} else {
  try {
    const { initializeApp } = await import(`${SDK}/firebase-app.js`);
    const { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut, deleteUser } = await import(`${SDK}/firebase-auth.js`);
    const { getFirestore, doc, getDoc, setDoc, deleteDoc, serverTimestamp } = await import(`${SDK}/firebase-firestore.js`);

    const app = initializeApp(cfg);
    const auth = getAuth(app);
    const db = getFirestore(app);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    let current = null, pushTimer = null;

    const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

    async function pull(user){
      const snap = await getDoc(doc(db, "users", user.uid));
      const local = window.PR.getState();
      if (snap.exists()) {
        const cloud = snap.data();
        // newest wins: the cloud copy replaces local only if it was saved later
        if ((cloud.updatedAt || 0) > (local.updatedAt || 0) && cloud.state) {
          window.PR.replaceState(JSON.parse(cloud.state));
          return;
        }
      }
      await push(true);
    }
    async function push(now){
      if (!current) return;
      clearTimeout(pushTimer);
      const run = async () => {
        const s = window.PR.getState();
        try {
          await setDoc(doc(db, "users", current.uid), {
            name: s.name || current.displayName || "",
            email: current.email || "",
            updatedAt: s.updatedAt || Date.now(),
            state: JSON.stringify(s),
            savedAt: serverTimestamp()
          });
          ui.set("synced", current);
        } catch (e) { ui.set("error", current); }
      };
      if (now) await run(); else pushTimer = setTimeout(run, 1500);
    }

    window.PRAuth = {
      async signIn(){
        // Pop-up first everywhere (redirects often lose the result in iPhone home-screen apps);
        // fall back to a full-page redirect only if pop-ups aren't possible.
        try {
          await signInWithPopup(auth, provider);
        } catch (e) {
          const code = (e && e.code) || "";
          if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") { ui.set("signed-out", null); throw e; }
          if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment" || standalone) {
            try { await signInWithRedirect(auth, provider); return; } catch (e2) { ui.set("error", null); throw e2; }
          }
          ui.set("error", null); throw e;
        }
      },
      async signOut(){ await signOut(auth); },
      // Short-lived proof of who she is, sent to the AI coach server (never stored).
      async idToken(){ return current ? await current.getIdToken() : null; },
      async deleteAccount(){
        if (!current) return;
        await deleteDoc(doc(db, "users", current.uid));
        try { await deleteUser(current); } catch (e) { /* needs a recent sign-in; data is already deleted */ await signOut(auth); }
      },
      push: () => push(false)
    };

    getRedirectResult(auth).catch(() => {});
    onAuthStateChanged(auth, async user => {
      current = user;
      if (user) { ui.set("syncing", user); try { await pull(user); ui.set("synced", user); } catch (e) { ui.set("error", user); } }
      else ui.set("signed-out", null);
    });
  } catch (e) {
    console.warn("Sign-in unavailable", e);
    ui.set("off", null);
  }
}
