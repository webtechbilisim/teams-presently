/* Presently — live org chart & presence for Microsoft Teams
 * Reporting tree from Microsoft Graph (manager / directReports) + live presence (Graph Presence).
 * Identity comes from the user's Teams sign-in: Nested App Authentication (NAA) inside Teams,
 * MSAL popup in a plain browser. The signed-in user is always the root of the chart.
 */
(function () {
  "use strict";

  const params = new URLSearchParams(location.search);
  const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  const CFG = Object.assign({
    clientId: "", maxDepth: 6,
    presenceRefreshSeconds: 30, orgRefreshMinutes: 30, loadPhotos: true
  }, window.APP_CONFIG || {});
  // On shared hosting every organization's Teams package passes its own Entra app ID in the
  // tab URL (?clientId=...), so one deployment serves many tenants. It overrides config.js.
  if (GUID.test(params.get("clientId") || "")) CFG.clientId = params.get("clientId");
  const DEMO = params.get("demo") === "1" || !CFG.clientId;
  const GRAPH = "https://graph.microsoft.com/v1.0";
  const SCOPES = ["User.Read", "User.Read.All", "Presence.Read.All"];
  const SELECT = "id,displayName,givenName,surname,jobTitle,department,mail,userPrincipalName,mobilePhone,businessPhones,officeLocation,accountEnabled";

  // ---------- Language (from the Teams locale, then the browser) ----------
  const I18N = window.PRESENTLY_I18N || {};
  let LOCALE = "en", L = I18N.en;
  function setLocale(tag) {
    const lang = String(tag || "").toLowerCase().split(/[-_]/)[0];
    LOCALE = tag || "en";
    L = I18N[lang] || I18N.en;
    document.documentElement.lang = lang || "en";
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = L[el.getAttribute("data-i18n")]; });
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      el.title = L[el.getAttribute("data-i18n-title")];
      el.setAttribute("aria-label", el.title);
    });
    $("search").placeholder = L.search;
  }
  const t = (key, vars) => String(L[key] != null ? L[key] : (I18N.en[key] || key))
    .replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] != null ? vars[k] : ""));
  const lower = (x) => String(x || "").toLocaleLowerCase(LOCALE);
  const cmp = (a, b) => String(a || "").localeCompare(String(b || ""), LOCALE);

  // ---------- Presence buckets ----------
  const BUCKETS = ["available", "busy", "dnd", "away", "ooo", "offline"];

  function bucketOf(p) {
    if (!p) return "offline";
    if (p.outOfOffice) return "ooo";
    switch (p.availability) {
      case "Available": case "AvailableIdle": return "available";
      case "Busy": case "BusyIdle": return "busy";
      case "DoNotDisturb": return "dnd";
      case "Away": case "BeRightBack": return "away";
      default: return "offline";
    }
  }
  function activityText(p) {
    const A = L.activity;
    if (!p) return A.PresenceUnknown;
    const a = p.activity && p.activity !== p.availability ? p.activity : p.availability;
    let txt = A[a] || A[p.availability] || a || A.PresenceUnknown;
    if (p.outOfOffice && a !== "OutOfOffice") txt += " · " + A.OutOfOffice;
    return txt;
  }
  const isOnline = (b) => b !== "offline" && b !== "ooo";

  // ---------- Uygulama durumu ----------
  const state = {
    people: new Map(), rootId: null, meId: null, presence: new Map(), photos: new Map(),
    collapsed: new Set(), view: "tree", query: "", statusFilter: null, panelId: null,
    inTeams: false, teamsUser: null, lastPresence: null, zoom: 1, centered: false, bgError: null
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const initials = (p) => {
    const parts = (p.displayName || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    return ((parts[0][0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toLocaleUpperCase(LOCALE);
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- Teams ----------
  async function initTeams() {
    if (!window.microsoftTeams) return false;
    try {
      await Promise.race([microsoftTeams.app.initialize(), sleep(2500).then(() => { throw new Error("timeout"); })]);
      const ctx = await microsoftTeams.app.getContext();
      applyTheme(ctx.app && ctx.app.theme);
      if (!params.get("lang")) setLocale(ctx.app && ctx.app.locale);
      // Identity of the signed-in Teams user: drives tenant, sign-in hint and chart root
      state.teamsUser = {
        id: ctx.user && ctx.user.id,
        tenantId: ctx.user && ctx.user.tenant && ctx.user.tenant.id,
        loginHint: ctx.user && (ctx.user.loginHint || ctx.user.userPrincipalName)
      };
      microsoftTeams.app.registerOnThemeChangeHandler(applyTheme);
      try { microsoftTeams.app.notifySuccess(); } catch (e) { /* ignore */ }
      return true;
    } catch (e) {
      return false;
    }
  }
  function applyTheme(theme) {
    document.body.classList.remove("theme-dark", "theme-contrast");
    if (theme === "dark") document.body.classList.add("theme-dark");
    if (theme === "contrast") document.body.classList.add("theme-contrast");
  }
  function openLink(url) {
    if (state.inTeams) { try { microsoftTeams.app.openLink(url); return; } catch (e) { /* fall back to the browser */ } }
    window.open(url, "_blank", "noopener");
  }

  // ---------- Authentication ----------
  let msalApp = null;
  async function initAuth() {
    const msalConfig = {
      auth: {
        clientId: CFG.clientId,
        // Tenant of the signed-in Teams user; "organizations" outside Teams (any work account)
        authority: "https://login.microsoftonline.com/" + ((state.teamsUser && state.teamsUser.tenantId) || "organizations"),
        redirectUri: new URL("redirect.html", location.href).href
      },
      cache: { cacheLocation: "localStorage" }
    };
    if (state.inTeams && msal.createNestablePublicClientApplication) {
      try { msalApp = await msal.createNestablePublicClientApplication(msalConfig); } catch (e) { msalApp = null; }
    }
    if (!msalApp) {
      msalApp = await msal.PublicClientApplication.createPublicClientApplication(msalConfig);
      await msalApp.handleRedirectPromise().catch(() => null);
    }
  }
  // Silent errors that only a user interaction (sign-in / consent) can fix
  const needsInteraction = (e) => !!e && (e.name === "InteractionRequiredAuthError" ||
    /no_account|interaction_required|consent_required|login_required|no_tokens_found|token_renewal/i.test(e.errorCode || ""));

  // interactive=false never opens a popup: it is used by background refreshes, which run
  // without a user gesture (popups would be blocked). Such failures are surfaced with a
  // "Sign in" button instead, and the popup only opens from that click.
  async function getToken(interactive) {
    if (!interactive) {
      const account = msalApp.getActiveAccount() || msalApp.getAllAccounts()[0];
      try {
        const r = await msalApp.acquireTokenSilent({ scopes: SCOPES, account: account || undefined });
        if (r.account) msalApp.setActiveAccount(r.account);
        return r.accessToken;
      } catch (e) {
        if (!needsInteraction(e) && account) throw e;
        const err = new Error(t("errConsent"));
        err.needsLogin = true;
        err.cause = e;
        throw err;
      }
    }
    const hint = state.teamsUser && state.teamsUser.loginHint;
    const r = await msalApp.acquireTokenPopup(Object.assign({ scopes: SCOPES }, hint ? { loginHint: hint } : {}));
    if (r.account) msalApp.setActiveAccount(r.account);
    return r.accessToken;
  }

  // ---------- Microsoft Graph ----------
  async function graph(path, options) {
    options = options || {};
    const url = path.startsWith("http") ? path : GRAPH + path;
    for (let attempt = 0; attempt < 4; attempt++) {
      const token = await getToken(false);
      const res = await fetch(url, {
        method: options.method || "GET",
        headers: Object.assign({ Authorization: "Bearer " + token }, options.body ? { "Content-Type": "application/json" } : {}),
        body: options.body ? JSON.stringify(options.body) : undefined
      });
      if (res.status === 429 || res.status === 503) {
        await sleep((parseInt(res.headers.get("Retry-After") || "2", 10) || 2) * 1000);
        continue;
      }
      if (options.raw) return res;
      if (!res.ok) {
        const err = new Error("Graph " + res.status + " " + url);
        err.status = res.status;
        try { err.detail = (await res.json()).error; } catch (e) { /* ignore */ }
        throw err;
      }
      return res.status === 204 ? null : res.json();
    }
    throw new Error(t("errThrottled"));
  }
  async function graphAll(path) {
    let out = [], next = path;
    while (next) { const r = await graph(next); out = out.concat(r.value || []); next = r["@odata.nextLink"]; }
    return out;
  }
  // Graph can throttle individual requests inside a $batch even when the batch itself returns 200.
  // Retry those (honouring Retry-After) so whole subtrees are never dropped silently.
  const TRANSIENT = (s) => s === 429 || s === 503 || s === 504;
  async function graphBatch(requests) {
    const done = new Map();
    let pending = requests;
    for (let attempt = 0; pending.length && attempt < 4; attempt++) {
      const r = await graph("/$batch", { method: "POST", body: { requests: pending } });
      let wait = 0;
      const retry = new Set();
      for (const resp of r.responses || []) {
        if (TRANSIENT(resp.status)) {
          const h = resp.headers || {};
          const ra = parseInt(h["Retry-After"] || h["retry-after"] || "2", 10) || 2;
          wait = Math.max(wait, ra);
          retry.add(resp.id);
        } else {
          done.set(resp.id, resp);
        }
      }
      pending = pending.filter((q) => retry.has(q.id));
      if (pending.length) await sleep(Math.min(wait, 30) * 1000);
    }
    if (pending.length) throw new Error(t("errThrottled"));
    return Array.from(done.values());
  }

  function toPerson(u, managerId, depth) {
    return {
      id: u.id, displayName: u.displayName || u.userPrincipalName, jobTitle: u.jobTitle || "", department: u.department || "",
      mail: u.mail || "", upn: u.userPrincipalName || u.mail || "", mobilePhone: u.mobilePhone || "",
      businessPhone: (u.businessPhones || [])[0] || "", officeLocation: u.officeLocation || "",
      managerId: managerId || null, depth: depth, children: []
    };
  }

  async function loadOrgFromGraph() {
    // The signed-in user is always the root: everyone sees their own reporting line.
    const me = await graph("/me?$select=" + SELECT);
    const root = me;

    const people = new Map();
    people.set(root.id, toPerson(root, null, 0));
    let level = [root.id];
    for (let depth = 0; level.length && depth < CFG.maxDepth; depth++) {
      const next = [];
      for (let i = 0; i < level.length; i += 20) {
        const chunk = level.slice(i, i + 20);
        const responses = await graphBatch(chunk.map((id, k) => ({
          id: String(k), method: "GET",
          url: "/users/" + id + "/directReports/microsoft.graph.user?$select=" + SELECT + "&$top=999"
        })));
        for (const resp of responses) {
          const managerId = chunk[parseInt(resp.id, 10)];
          if (resp.status !== 200) continue;
          let reports = resp.body.value || [];
          if (resp.body["@odata.nextLink"]) reports = reports.concat(await graphAll(resp.body["@odata.nextLink"]));
          for (const u of reports) {
            if (u.accountEnabled === false || people.has(u.id)) continue;
            people.set(u.id, toPerson(u, managerId, depth + 1));
            next.push(u.id);
          }
        }
      }
      level = next;
    }
    finalizeTree(people, root.id, me.id);
  }

  async function loadPresenceFromGraph() {
    const ids = Array.from(state.people.keys());
    const map = new Map();
    for (let i = 0; i < ids.length; i += 650) {
      const r = await graph("/communications/getPresencesByUserId", { method: "POST", body: { ids: ids.slice(i, i + 650) } });
      for (const p of r.value || []) {
        map.set(p.id, {
          availability: p.availability, activity: p.activity,
          outOfOffice: !!(p.outOfOfficeSettings && p.outOfOfficeSettings.isOutOfOffice)
        });
      }
    }
    state.presence = map;
  }

  // Photos: lazy-loaded for visible cards, at most 4 concurrent requests
  const photoQueue = [];
  let photoActive = 0;
  const photoObserver = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      photoObserver.unobserve(en.target);
      const id = en.target.getAttribute("data-photo");
      if (id && !state.photos.has(id)) { state.photos.set(id, "pending"); photoQueue.push(id); pumpPhotos(); }
    }
  }, { rootMargin: "200px" }) : null;
  async function pumpPhotos() {
    while (photoActive < 4 && photoQueue.length) {
      const id = photoQueue.shift();
      photoActive++;
      (async () => {
        try {
          const res = await graph("/users/" + id + "/photos/64x64/$value", { raw: true });
          state.photos.set(id, res.ok ? URL.createObjectURL(await res.blob()) : null);
        } catch (e) { state.photos.set(id, null); }
        photoActive--;
        const url = state.photos.get(id);
        if (url) document.querySelectorAll('[data-photo="' + id + '"] .img').forEach((el) => { el.innerHTML = '<img alt="" src="' + url + '">'; });
        pumpPhotos();
      })();
    }
  }

  // ---------- Demo data ----------
  function loadOrgDemo() {
    // Sample organization (demo mode). The signed-in user ("you") is the Engineering Director.
    const raw = [
      ["ceo", null, "Olivia Bennett", "Chief Executive Officer", "Leadership", "London"],
      ["d1", "ceo", "Daniel Moreau", "Director of Engineering", "Engineering", "Paris"],
      ["t1", "d1", "Priya Sharma", "Backend Lead", "Engineering", "Bengaluru"],
      ["t2", "d1", "Lucas Silva", "Frontend Lead", "Engineering", "São Paulo"],
      ["t3", "d1", "Hannah Schmidt", "DevOps Engineer", "Engineering", "Berlin"],
      ["e1", "t1", "Kenji Tanaka", "Senior Software Engineer", "Engineering", "Tokyo"],
      ["e2", "t1", "Amara Okafor", "Software Engineer", "Engineering", "Lagos"],
      ["e3", "t1", "Mateo García", "Software Engineer", "Engineering", "Madrid"],
      ["e4", "t1", "Elif Yıldız", "IoT Engineer", "Engineering", "Istanbul"],
      ["e5", "t2", "Sofia Rossi", "Senior Frontend Engineer", "Engineering", "Milan"],
      ["e6", "t2", "Noah Williams", "Frontend Engineer", "Engineering", "Toronto"],
      ["e7", "t2", "Mei Chen", "UI Engineer", "Engineering", "Singapore"]
    ];
    const people = new Map();
    const depthOf = (id) => { let d = 0, cur = raw.find((r) => r[0] === id); while (cur && cur[1]) { d++; cur = raw.find((r) => r[0] === cur[1]); } return d; };
    raw.forEach(([id, mgr, name, title, dept, city], i) => {
      const slug = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").toLowerCase().replace(/\s+/g, ".");
      people.set(id, toPerson({
        id, displayName: name, jobTitle: title, department: dept, mail: slug + "@contoso.com", userPrincipalName: slug + "@contoso.com",
        businessPhones: ["+1 555 01" + String(i).padStart(2, "0")], officeLocation: city
      }, mgr, depthOf(id)));
    });
    finalizeTree(people, "d1", "d1");
  }
  const DEMO_STATES = [
    ["Available", "Available", 30], ["Busy", "InAMeeting", 14], ["Busy", "InACall", 8], ["Busy", "Busy", 5],
    ["DoNotDisturb", "Presenting", 4], ["DoNotDisturb", "DoNotDisturb", 3], ["Away", "Away", 9],
    ["BeRightBack", "BeRightBack", 5], ["Offline", "Offline", 9], ["OOO", "OutOfOffice", 3]
  ];
  function randomPresence() {
    let r = Math.random() * DEMO_STATES.reduce((a, s) => a + s[2], 0);
    for (const s of DEMO_STATES) {
      if ((r -= s[2]) <= 0) return s[0] === "OOO"
        ? { availability: "Offline", activity: "OutOfOffice", outOfOffice: true }
        : { availability: s[0], activity: s[1], outOfOffice: false };
    }
    return { availability: "Available", activity: "Available", outOfOffice: false };
  }
  function loadPresenceDemo() {
    const map = new Map();
    for (const id of state.people.keys()) {
      const prev = state.presence.get(id);
      map.set(id, prev && Math.random() > 0.2 ? prev : randomPresence());
    }
    state.presence = map;
  }

  // ---------- Tree ----------
  function finalizeTree(people, rootId, meId) {
    // Keep only people below the root
    const keep = new Set([rootId]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const p of people.values()) if (!keep.has(p.id) && keep.has(p.managerId)) { keep.add(p.id); grew = true; }
    }
    for (const id of Array.from(people.keys())) if (!keep.has(id)) people.delete(id);
    const base = people.get(rootId).depth;
    for (const p of people.values()) { p.depth -= base; p.children = []; }
    people.get(rootId).managerId = null;
    for (const p of people.values()) {
      if (p.managerId && people.has(p.managerId)) people.get(p.managerId).children.push(p.id);
    }
    const byName = (a, b) => people.get(a).displayName.localeCompare(people.get(b).displayName, LOCALE);
    for (const p of people.values()) {
      // Managers first, then alphabetical
      p.children.sort((a, b) => (people.get(b).children.length > 0) - (people.get(a).children.length > 0) || byName(a, b));
    }
    const firstLoad = state.people.size === 0;
    state.people = people; state.rootId = rootId; state.meId = meId;
    if (firstLoad) {
      for (const p of people.values()) if (p.depth >= 2 && p.children.length) state.collapsed.add(p.id);
      // Keep the signed-in user's path expanded
      let cur = people.get(meId);
      while (cur && cur.managerId) { state.collapsed.delete(cur.managerId); cur = people.get(cur.managerId); }
    }
  }
  function descendants(id) {
    const out = [], stack = [...state.people.get(id).children];
    while (stack.length) { const c = stack.pop(); out.push(c); stack.push(...state.people.get(c).children); }
    return out;
  }
  function matches(p) {
    if (state.statusFilter && bucketOf(state.presence.get(p.id)) !== state.statusFilter) return false;
    if (!state.query) return true;
    const q = lower(state.query);
    return [p.displayName, p.jobTitle, p.department, p.mail].some((x) => lower(x).includes(q));
  }
  const filtering = () => !!(state.query || state.statusFilter);

  // ---------- Rendering ----------
  function avatarHtml(p, big) {
    const b = bucketOf(state.presence.get(p.id));
    const photo = state.photos.get(p.id);
    const inner = photo && photo !== "pending" ? '<img alt="" src="' + photo + '">' : esc(initials(p));
    return '<span class="avatar" data-photo="' + esc(p.id) + '"><span class="img">' + inner + '</span>' +
      '<span class="dot ' + b + '" title="' + esc(activityText(state.presence.get(p.id))) + '"></span></span>';
  }
  function cardHtml(p, opts) {
    const pr = state.presence.get(p.id);
    let stat = "";
    if (opts && opts.teamStat && p.children.length) {
      const d = descendants(p.id);
      const on = d.filter((id) => isOnline(bucketOf(state.presence.get(id)))).length;
      stat = '<span class="teamstat" title="' + esc(t("onlineTip")) + '">' + esc(t("onlineOf", { on: on, total: d.length })) + "</span>";
    }
    const hit = state.query && matches(p) ? " hit" : "";
    return '<button class="card' + (p.id === state.meId ? " me" : "") + hit + '" data-id="' + esc(p.id) + '">' +
      avatarHtml(p) +
      '<span class="info"><div class="name">' + esc(p.displayName) + (p.id === state.meId ? " (" + esc(t("you")) + ")" : "") + "</div>" +
      '<div class="sub">' + esc([p.jobTitle, p.department].filter(Boolean).join(" · ")) + "</div></span>" +
      '<span class="act">' + esc(activityText(pr)) + "</span>" + stat + "</button>";
  }

  function renderSummary() {
    const counts = {};
    for (const id of state.people.keys()) { const b = bucketOf(state.presence.get(id)); counts[b] = (counts[b] || 0) + 1; }
    const total = state.people.size;
    const online = Object.keys(counts).filter(isOnline).reduce((a, k) => a + counts[k], 0);
    let html = '<button class="chip' + (!state.statusFilter ? " active" : "") + '" data-status=""><span>' + esc(t("all")) + '</span><span class="n">' + total + "</span>" +
      '<span style="color:var(--muted)">· ' + esc(t("online", { n: online })) + "</span></button>";
    for (const b of BUCKETS) {
      html += '<button class="chip' + (state.statusFilter === b ? " active" : "") + '" data-status="' + b + '">' +
        '<span class="dot ' + b + '"></span><span>' + esc(L.status[b]) + '</span><span class="n">' + (counts[b] || 0) + "</span></button>";
    }
    $("summary").innerHTML = html;
  }

  function chartCard(p, kidCount, collapsed) {
    const pr = state.presence.get(p.id);
    const b = bucketOf(pr);
    let stat = "";
    if (p.children.length) {
      const d = descendants(p.id);
      const on = d.filter((id) => isOnline(bucketOf(state.presence.get(id)))).length;
      stat = '<div class="teamstat" title="' + esc(t("onlineTip")) + '">' + esc(t("onlineOf", { on: on, total: d.length })) + "</div>";
    }
    const hit = state.query && matches(p) ? " hit" : "";
    let h = '<div class="onode"><button class="ocard st-' + b + (p.id === state.meId ? " me" : "") + hit + '" data-id="' + esc(p.id) + '">' +
      avatarHtml(p) +
      '<div class="name">' + esc(p.displayName) + "</div>" +
      '<div class="title">' + esc(p.jobTitle || p.department || "") + "</div>" +
      '<div class="status"><span class="dot inline ' + b + '"></span>' + esc(activityText(pr)) + "</div>" + stat + "</button>";
    if (kidCount) {
      h += '<button class="expander" data-toggle="' + esc(p.id) + '" title="' + esc(collapsed ? t("showTeam") : t("hideTeam")) + '">' +
        (collapsed ? "+" + kidCount : "−") + "</button>";
    }
    return h + "</div>";
  }

  function renderTree() {
    let visible = null;
    if (filtering()) {
      visible = new Set();
      for (const p of state.people.values()) {
        if (!matches(p)) continue;
        let cur = p;
        while (cur) { visible.add(cur.id); cur = cur.managerId ? state.people.get(cur.managerId) : null; }
      }
      if (!visible.size) return '<div class="state">' + esc(t("noMatch")) + "</div>";
    }
    const kidsOf = (id) => state.people.get(id).children.filter((c) => !visible || visible.has(c));
    const node = (id) => {
      const p = state.people.get(id);
      const kids = kidsOf(id);
      const collapsed = !visible && state.collapsed.has(id);
      let h = "<li>" + chartCard(p, kids.length, collapsed);
      if (kids.length && !collapsed) {
        const allLeaves = kids.every((c) => kidsOf(c).length === 0);
        if (allLeaves && kids.length >= 4) {
          // Many leaf reports: show them as a grid box instead of a very wide row
          h += '<ul class="leafs"><li><div class="leafbox"><div class="leafgrid">' +
            kids.map((c) => chartCard(state.people.get(c), 0, false)).join("") + "</div></div></li></ul>";
        } else {
          h += "<ul>" + kids.map(node).join("") + "</ul>";
        }
      }
      return h + "</li>";
    };
    const lonely = !visible && state.people.size === 1 ? '<div class="state">' + esc(t("noReports")) + "</div>" : "";
    return '<div class="org-wrap" style="zoom:' + state.zoom + '"><ul class="org">' + node(state.rootId) + "</ul></div>" + lonely;
  }

  function renderDept() {
    const groups = new Map();
    for (const p of state.people.values()) {
      if (!matches(p)) continue;
      const k = p.department || t("noDept");
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(p);
    }
    if (!groups.size) return '<div class="state">' + esc(t("noMatch")) + "</div>";
    const order = { available: 0, busy: 1, dnd: 2, away: 3, ooo: 4, offline: 5 };
    return Array.from(groups.keys()).sort(cmp).map((k) => {
      const list = groups.get(k).sort((a, b) =>
        order[bucketOf(state.presence.get(a.id))] - order[bucketOf(state.presence.get(b.id))] || cmp(a.displayName, b.displayName));
      const on = list.filter((p) => isOnline(bucketOf(state.presence.get(p.id)))).length;
      return '<section class="dept"><h2>' + esc(k) + ' <span class="teamstat">' + esc(t("onlineOf", { on: on, total: list.length })) + "</span></h2>" +
        '<div class="grid">' + list.map((p) => cardHtml(p)).join("") + "</div></section>";
    }).join("");
  }

  function renderPanel() {
    if (!state.panelId || !state.people.has(state.panelId)) { $("panel").hidden = true; return; }
    const p = state.people.get(state.panelId);
    const pr = state.presence.get(p.id);
    const mgr = p.managerId ? state.people.get(p.managerId) : null;
    const row = (k, v) => (v ? "<dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd>" : "");
    $("panelBody").innerHTML =
      '<div class="head">' + avatarHtml(p, true) + "<h3>" + esc(p.displayName) + "</h3>" +
      '<div style="color:var(--muted)">' + esc(p.jobTitle) + "</div>" +
      '<div><span class="dot ' + bucketOf(pr) + '" style="position:relative;display:inline-block;vertical-align:-1px"></span> ' + esc(activityText(pr)) + "</div></div>" +
      "<dl>" + row(t("department"), p.department) + row(t("manager"), mgr && mgr.displayName) +
      row(t("team"), p.children.length ? t("directReports", { n: p.children.length }) : "") +
      row(t("email"), p.mail) + row(t("phone"), p.businessPhone) + row(t("mobile"), p.mobilePhone) + row(t("office"), p.officeLocation) + "</dl>" +
      '<div class="actions">' +
      '<button class="primary" data-action="chat">' + esc(t("chat")) + "</button>" +
      '<button data-action="call">' + esc(t("call")) + "</button>" +
      (p.mail ? '<button data-action="mail">' + esc(t("email")) + "</button>" : "") + "</div>";
    $("panel").hidden = false;
    observePhotos($("panelBody"));
  }

  function observePhotos(root) {
    if (DEMO || !CFG.loadPhotos || !photoObserver) return;
    root.querySelectorAll("[data-photo]").forEach((el) => {
      if (!state.photos.has(el.getAttribute("data-photo"))) photoObserver.observe(el);
    });
  }

  function render() {
    renderSummary();
    $("content").innerHTML = state.view === "tree" ? renderTree() : renderDept();
    $("zoomCtl").hidden = state.view !== "tree";
    if (state.view === "tree" && !state.centered && state.people.size) { state.centered = true; fitChart(); }
    renderPanel();
    observePhotos($("content"));
    renderFooter();
  }

  // Footer: last successful update, or a visible warning when background refreshes fail
  // (so stale presence is never shown as if it were live).
  function renderFooter() {
    const el = $("updated");
    const e = state.bgError;
    el.parentElement.classList.toggle("stale", !!e);
    if (!e) {
      if (state.lastPresence) {
        el.textContent = t("footer", {
          n: state.people.size, time: state.lastPresence.toLocaleTimeString(LOCALE), s: CFG.presenceRefreshSeconds
        });
      }
      return;
    }
    const since = state.lastPresence ? state.lastPresence.toLocaleTimeString(LOCALE) : "—";
    el.innerHTML = "⚠ " + esc(t("stale", { time: since })) + " " + esc(explain(e)) +
      (isLoginError(e) ? ' <button class="chip active" id="footerLogin">' + esc(t("signIn")) + "</button>" : "");
    const btn = $("footerLogin");
    if (btn) btn.onclick = () => { getToken(true).then(() => refreshAll()).catch(backgroundError); };
  }
  function backgroundError(e) {
    console.error(e);
    state.bgError = e;
    renderFooter();
  }

  function showState(msg, isError, withLogin) {
    $("content").innerHTML = '<div class="state' + (isError ? " error" : "") + '">' + esc(msg) +
      (withLogin ? '<div style="margin-top:12px"><button class="chip active" id="loginBtn">' + esc(t("signIn")) + '</button></div>' : "") + "</div>";
    if (withLogin) $("loginBtn").onclick = () => { getToken(true).then(() => start()).catch((e) => showState(explain(e), true, true)); };
  }
  const isLoginError = (e) => !!e && (e.needsLogin || e.name === "InteractionRequiredAuthError" ||
    e.name === "BrowserAuthError" || /popup|interaction/i.test(e.errorCode || ""));
  function explain(e) {
    if (e && e.needsLogin) return t("errConsent");
    if (e && e.status === 403) return t("errForbidden");
    if (e && (e.errorCode || "").match(/popup|interaction|consent/i)) return t("errConsent");
    return t("errGeneric", { msg: (e && (e.detail && e.detail.message || e.message)) || e });
  }

  // ---------- Data loop ----------
  async function refreshPresence() {
    if (DEMO) loadPresenceDemo(); else await loadPresenceFromGraph();
    state.lastPresence = new Date();
    state.bgError = null;
    render();
  }
  async function refreshAll() {
    const btn = $("refresh");
    btn.classList.add("spin");
    try {
      if (DEMO) loadOrgDemo(); else await loadOrgFromGraph();
      await refreshPresence();
    } finally { btn.classList.remove("spin"); }
  }

  let timersStarted = false;
  async function start() {
    showState(t("loading"));
    try {
      await refreshAll();
    } catch (e) {
      console.error(e);
      showState(explain(e), true, isLoginError(e));
      return;
    }
    if (timersStarted) return;
    timersStarted = true;
    setInterval(() => { if (!document.hidden) refreshPresence().catch(backgroundError); }, CFG.presenceRefreshSeconds * 1000);
    setInterval(() => { refreshAll().catch(backgroundError); }, CFG.orgRefreshMinutes * 60 * 1000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && state.lastPresence && Date.now() - state.lastPresence > CFG.presenceRefreshSeconds * 1000) refreshPresence().catch(backgroundError);
    });
  }

  // ---------- Events ----------
  function bindEvents() {
    let t;
    $("search").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { state.query = e.target.value.trim(); state.centered = false; render(); }, 150); });
    $("viewTree").onclick = () => setView("tree");
    $("viewDept").onclick = () => setView("dept");
    $("refresh").onclick = () => {
      // A user click may open the sign-in popup; with data on screen keep it and warn in the footer
      const run = state.bgError && isLoginError(state.bgError) ? getToken(true).then(refreshAll) : refreshAll();
      run.catch((e) => { if (state.people.size) backgroundError(e); else showState(explain(e), true, isLoginError(e)); });
    };
    $("summary").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-status]");
      if (!chip) return;
      const s = chip.getAttribute("data-status") || null;
      state.statusFilter = state.statusFilter === s ? null : s;
      state.centered = false;
      render();
    });
    $("content").addEventListener("click", (e) => {
      const tg = e.target.closest("[data-toggle]");
      if (tg) {
        const id = tg.getAttribute("data-toggle");
        const c = $("content"), before = tg.getBoundingClientRect();
        if (state.collapsed.has(id)) state.collapsed.delete(id); else state.collapsed.add(id);
        render();
        // Keep the clicked node in place on screen
        const after = c.querySelector('[data-toggle="' + id + '"]');
        if (after) { const r = after.getBoundingClientRect(); c.scrollLeft += r.left - before.left; c.scrollTop += r.top - before.top; }
        return;
      }
      const card = e.target.closest(".card[data-id], .ocard[data-id]");
      if (card) { state.panelId = card.getAttribute("data-id"); renderPanel(); }
    });
    $("zoomIn").onclick = () => setZoom(state.zoom + 0.1);
    $("zoomOut").onclick = () => setZoom(state.zoom - 0.1);
    $("zoomFit").onclick = fitChart;
    bindPan();
    $("panelClose").onclick = () => { state.panelId = null; renderPanel(); };
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") { state.panelId = null; renderPanel(); } });
    $("panelBody").addEventListener("click", (e) => {
      const a = e.target.closest("[data-action]");
      if (!a) return;
      const p = state.people.get(state.panelId);
      const user = encodeURIComponent(p.upn || p.mail);
      const act = a.getAttribute("data-action");
      if (act === "chat") openLink("https://teams.microsoft.com/l/chat/0/0?users=" + user);
      if (act === "call") openLink("https://teams.microsoft.com/l/call/0/0?users=" + user);
      if (act === "mail") window.open("mailto:" + p.mail);
    });
  }
  function setZoom(z) {
    state.zoom = Math.max(0.3, Math.min(1.5, Math.round(z * 100) / 100));
    const w = document.querySelector(".org-wrap");
    if (w) w.style.zoom = state.zoom;
    $("zoomVal").textContent = Math.round(state.zoom * 100) + "%";
  }
  function fitChart() {
    const w = document.querySelector(".org-wrap");
    if (!w) return;
    w.style.zoom = 1;
    const base = w.offsetWidth; // unzoomed width
    const avail = $("content").clientWidth - 24;
    setZoom(Math.min(1, avail / base));
    const c = $("content");
    c.scrollLeft = (c.scrollWidth - c.clientWidth) / 2;
    c.scrollTop = 0;
  }
  function bindPan() {
    const c = $("content");
    let drag = null;
    c.addEventListener("mousedown", (e) => {
      if (state.view !== "tree" || e.button !== 0 || e.target.closest("button")) return;
      drag = { x: e.clientX, y: e.clientY, l: c.scrollLeft, t: c.scrollTop };
      c.classList.add("grabbing");
    });
    window.addEventListener("mousemove", (e) => {
      if (!drag) return;
      c.scrollLeft = drag.l - (e.clientX - drag.x);
      c.scrollTop = drag.t - (e.clientY - drag.y);
    });
    window.addEventListener("mouseup", () => { drag = null; c.classList.remove("grabbing"); });
    c.addEventListener("wheel", (e) => {
      if (state.view !== "tree" || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      setZoom(state.zoom * (e.deltaY < 0 ? 1.1 : 0.9));
    }, { passive: false });
  }

  function setView(v) {
    state.view = v;
    $("viewTree").classList.toggle("active", v === "tree");
    $("viewDept").classList.toggle("active", v === "dept");
    $("viewTree").setAttribute("aria-selected", v === "tree");
    $("viewDept").setAttribute("aria-selected", v === "dept");
    if (v === "tree") state.centered = false;
    render();
  }

  // ---------- Boot ----------
  (async function boot() {
    setLocale(params.get("lang") || navigator.language || "en");
    bindEvents();
    if (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches) applyTheme("dark");
    if (params.get("theme")) applyTheme(params.get("theme"));
    state.inTeams = await initTeams();
    if (DEMO) { $("modeBadge").hidden = false; }
    else {
      try { await initAuth(); }
      catch (e) { showState(explain(e), true); return; }
    }
    start();
  })();
})();
