"use client";
import { useState, type FormEvent } from "react";
import {
  api,
  ApiError,
  message,
  type User,
  type Offer,
  type Application,
  type Convention,
  type Dashboard,
} from "@/lib/client";

type View = "dashboard" | "offers" | "applications" | "conventions";
const labels: Record<View, string> = {
  dashboard: "Vue d’ensemble",
  offers: "Offres de stage",
  applications: "Candidatures",
  conventions: "Conventions",
};
const roles = {
  STUDENT: "Étudiant",
  COMPANY: "Entreprise",
  ADMIN: "Administration",
};
const statusLabels: Record<string, string> = {
  PENDING: "En attente",
  ACCEPTED: "Acceptée",
  REJECTED: "Refusée",
  VALIDATED: "Validée",
  OPEN: "Ouverte",
  EXPIRED: "Expirée",
};
const today = () => new Date().toISOString().slice(0, 10);
const dateLabel = (date: string) =>
  date ? date.slice(0, 10).split("-").reverse().join("/") : "—";
function Badge({ status }: { status: string }) {
  return (
    <span className={"badge " + status.toLowerCase()}>
      {statusLabels[status] || status}
    </span>
  );
}
function Field({
  label,
  name,
  type = "text",
  value,
  maxLength,
  minLength,
  min,
}: {
  label: string;
  name: string;
  type?: string;
  value?: string;
  maxLength?: number;
  minLength?: number;
  min?: string;
}) {
  return (
    <label>
      {label}
      <input
        required
        name={name}
        type={type}
        defaultValue={value}
        maxLength={maxLength}
        minLength={minLength}
        min={min}
        autoComplete={
          name === "email"
            ? "email"
            : name === "password"
              ? "current-password"
              : undefined
        }
      />
    </label>
  );
}
function Stats({
  data,
  user,
  go,
}: {
  data: Dashboard;
  user: User;
  go: (v: View) => void;
}) {
  const cards = [
    {
      title: user.role === "COMPANY" ? "Mes offres" : "Offres de stage",
      value: data.offers.total,
      detail:
        data.offers.open + " ouvertes · " + data.offers.expired + " expirées",
      view: "offers" as const,
    },
    {
      title: "Candidatures",
      value: data.applications.total,
      detail:
        data.applications.pending +
        " en attente · " +
        data.applications.accepted +
        " acceptées",
      view: "applications" as const,
    },
    {
      title: "Conventions",
      value: data.conventions.total,
      detail:
        data.conventions.pending +
        " en attente · " +
        data.conventions.validated +
        " validées",
      view: "conventions" as const,
    },
  ];
  return (
    <>
      <div className="stats">
        {cards.map((c) => (
          <button className="stat" key={c.view} onClick={() => go(c.view)}>
            <span>{c.title}</span>
            <strong>{c.value}</strong>
            <small>{c.detail}</small>
            <span className="statlink">Consulter →</span>
          </button>
        ))}
        {data.users && (
          <article className="stat">
            <span>Utilisateurs</span>
            <strong>{data.users.total}</strong>
            <small>
              {data.users.students} étudiants · {data.users.companies}{" "}
              entreprises · {data.users.administrators} admins
            </small>
          </article>
        )}
      </div>
      <section className="panel">
        <h2>Suivi des candidatures</h2>
        {Object.entries({
          PENDING: data.applications.pending,
          ACCEPTED: data.applications.accepted,
          REJECTED: data.applications.rejected,
        }).map(([status, n]) => (
          <div className="bar-row" key={status}>
            <Badge status={status} />
            <div className="bar">
              <i
                style={{
                  width:
                    (data.applications.total
                      ? (n / data.applications.total) * 100
                      : 0) + "%",
                }}
                className={status.toLowerCase()}
              />
            </div>
            <strong>{n}</strong>
          </div>
        ))}
      </section>
      <section className="panel">
        <h2>Votre parcours</h2>
        <div className="steps">
          {(user.role === "STUDENT"
            ? [
                "Choisir une offre",
                "Envoyer sa candidature",
                "Demander la convention",
                "Suivre sa validation",
              ]
            : user.role === "COMPANY"
              ? [
                  "Publier une offre",
                  "Examiner les candidatures",
                  "Accepter ou refuser",
                  "Suivre les conventions",
                ]
              : [
                  "Consulter les candidatures",
                  "Examiner les conventions",
                  "Valider ou refuser",
                ]
          ).map((s, i) => (
            <div key={s}>
              <span>{i + 1}</span>
              {s}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [view, setView] = useState<View>("dashboard");
  const [offers, setOffers] = useState<Offer[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [conventions, setConventions] = useState<Convention[]>([]);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [filter, setFilter] = useState("");
  const [mine, setMine] = useState(true);
  const [editor, setEditor] = useState<Offer | "new" | null>(null);
  const [print, setPrint] = useState<Convention | null>(null);

  function logout() {
    setUser(null);
    setOffers([]);
    setApplications([]);
    setConventions([]);
    setDashboard(null);
    setEditor(null);
    setPrint(null);
    setView("dashboard");
    setNotice(null);
    setMode("login");
    setQuery("");
    setLocation("");
    setFilter("");
    setMine(true);
  }
  function fail(e: unknown) {
    if (e instanceof ApiError && e.status === 401 && user) logout();
    setNotice({ text: message(e), ok: false });
  }
  async function refresh(u: User) {
    const [o, a, c, d] = await Promise.all([
      api<Offer[]>("offers", u.token),
      api<Application[]>("applications", u.token),
      api<Convention[]>("conventions", u.token),
      api<Dashboard>("dashboard", u.token),
    ]);
    setOffers(o);
    setApplications(a);
    setConventions(c);
    setDashboard(d);
  }
  function go(v: View) {
    setView(v);
    setQuery("");
    setLocation("");
    setFilter("");
    setEditor(null);
    setPrint(null);
    setNotice(null);
  }
  async function reload() {
    if (!user) return;
    setBusy(true);
    setNotice(null);
    try {
      await refresh(user);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  async function authenticate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    const body = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (mode === "register") {
        await api("auth/register", undefined, "POST", body);
        setMode("login");
        setNotice({ text: "Compte créé. Connectez-vous.", ok: true });
      } else {
        const u = await api<User>("auth/login", undefined, "POST", body);
        await refresh(u);
        setUser(u);
        go("dashboard");
      }
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }
  async function act(
    path: string,
    method: string,
    body: unknown,
    success: string,
  ) {
    if (!user || busy) return false;
    setBusy(true);
    setNotice(null);
    try {
      await api(path, user.token, method, body);
    } catch (e) {
      fail(e);
      setBusy(false);
      return false;
    }
    try {
      await refresh(user);
      setNotice({ text: success, ok: true });
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) fail(e);
      else
        setNotice({
          text: success + " Actualisez pour recharger les données.",
          ok: true,
        });
    } finally {
      setBusy(false);
    }
    return true;
  }
  async function saveOffer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    if (
      await act(
        editor === "new" ? "offers" : "offers/" + (editor as Offer).id,
        editor === "new" ? "POST" : "PUT",
        body,
        editor === "new" ? "Offre publiée." : "Offre modifiée.",
      )
    )
      setEditor(null);
  }
  const matches = (...parts: string[]) =>
    parts
      .join(" ")
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase());
  const displayedOffers = offers.filter(
    (o) =>
      (user?.role !== "COMPANY" || !mine || o.company_id === user.id) &&
      matches(o.title, o.description, o.company_name, o.location) &&
      o.location.toLowerCase().includes(location.toLowerCase()) &&
      (!filter ||
        (filter === "open" ? o.deadline >= today() : o.deadline < today())),
  );
  const activityMatches = (a: Application | Convention) =>
    matches(a.offer_title, a.student_name, a.company_name, a.location) &&
    (!filter || a.status === filter);
  const brand = (
    <div className="brand">
      <span className="brand-icon">SC</span>
      <span>
        StageConnect<small>Plateforme de stages</small>
      </span>
    </div>
  );
  const banner = notice && (
    <div
      className={"notice " + (notice.ok ? "success" : "error")}
      role={notice.ok ? "status" : "alert"}
    >
      {notice.text}
      <button aria-label="Fermer le message" onClick={() => setNotice(null)}>
        ×
      </button>
    </div>
  );
  if (!user)
    return (
      <main className="landing">
        <section className="intro">
          {brand}
          <div className="intro-copy">
            <p className="eyebrow">Étudiants · Entreprises · Administration</p>
            <h1>Votre avenir professionnel commence ici.</h1>
            <p>
              Trouvez un stage, recrutez des talents et suivez vos conventions
              dans un espace de travail commun.
            </p>
            <div className="intro-features">
              <div>
                <b>01</b>
                <span>Des offres accessibles et organisées</span>
              </div>
              <div>
                <b>02</b>
                <span>Un suivi clair des candidatures</span>
              </div>
              <div>
                <b>03</b>
                <span>La validation des conventions en ligne</span>
              </div>
            </div>
          </div>
          <small>StageConnect · Projet Master DevOps & Cloud Computing</small>
        </section>
        <section className="auth-side">
          <div className="auth-card">
            <h2>{mode === "login" ? "Bienvenue" : "Créer un compte"}</h2>
            <p>
              {mode === "login"
                ? "Connectez-vous à votre espace."
                : "Inscrivez-vous en tant qu’étudiant ou entreprise."}
            </p>
            <div className="switch">
              {(["login", "register"] as const).map((m) => (
                <button
                  key={m}
                  disabled={busy}
                  className={mode === m ? "selected" : ""}
                  onClick={() => {
                    setMode(m);
                    setNotice(null);
                  }}
                >
                  {m === "login" ? "Connexion" : "Inscription"}
                </button>
              ))}
            </div>
            {banner}
            <form className="form" key={mode} onSubmit={authenticate}>
              <fieldset disabled={busy}>
                {mode === "register" && (
                  <Field label="Nom complet" name="name" maxLength={100} />
                )}
                <Field
                  label="Adresse e-mail"
                  name="email"
                  type="email"
                  maxLength={150}
                />
                <Field
                  label="Mot de passe"
                  name="password"
                  type="password"
                  minLength={mode === "register" ? 8 : undefined}
                />
                {mode === "register" && (
                  <label>
                    Type de compte
                    <select name="role">
                      <option value="STUDENT">Étudiant</option>
                      <option value="COMPANY">Entreprise</option>
                    </select>
                  </label>
                )}
                <button className="primary wide">
                  {busy
                    ? "Veuillez patienter…"
                    : mode === "login"
                      ? "Se connecter"
                      : "Créer mon compte"}
                </button>
              </fieldset>
            </form>
          </div>
        </section>
      </main>
    );

  return (
    <div className="shell">
      <aside className="sidebar">
        {brand}
        <p className="nav-label">ESPACE {roles[user.role].toUpperCase()}</p>
        <nav aria-label="Navigation principale">
          {(Object.keys(labels) as View[]).map((v, i) => (
            <button
              key={v}
              disabled={busy}
              aria-current={view === v ? "page" : undefined}
              className={view === v ? "active" : ""}
              onClick={() => go(v)}
            >
              <span aria-hidden>{["▦", "▤", "▧", "▣"][i]}</span>
              {labels[v]}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="avatar">{user.name.slice(0, 2).toUpperCase()}</span>
          <div>
            <strong>{user.name}</strong>
            <small>{roles[user.role]}</small>
          </div>
          <button
            onClick={logout}
            disabled={busy}
            title="Déconnexion"
            aria-label="Déconnexion"
          >
            ↪
          </button>
        </div>
      </aside>
      <main className="workspace">
        <header className="topbar">
          <span>StageConnect / {labels[view]}</span>
          <button className="secondary" onClick={reload} disabled={busy}>
            {busy ? "Chargement…" : "↻ Actualiser"}
          </button>
        </header>
        <div className="content">
          <div className="heading">
            <div>
              <p className="eyebrow">{roles[user.role]}</p>
              <h1>
                {view === "dashboard" ? "Bonjour, " + user.name : labels[view]}
              </h1>
              <p>
                {view === "dashboard"
                  ? "Retrouvez vos indicateurs et vos prochaines actions."
                  : view === "offers"
                    ? "Consultez les stages et gérez vos opportunités."
                    : view === "applications"
                      ? "Suivez les décisions et les demandes de stage."
                      : "Suivez le traitement des conventions de stage."}
              </p>
            </div>
            {view === "offers" && user.role === "COMPANY" && (
              <button
                className="primary"
                disabled={busy}
                onClick={() => setEditor("new")}
              >
                + Publier une offre
              </button>
            )}
          </div>
          {!editor && banner}
          {view === "dashboard" && dashboard && (
            <Stats data={dashboard} user={user} go={go} />
          )}
          {view !== "dashboard" && (
            <div className="filters">
              <label>
                Recherche
                <input
                  type="search"
                  placeholder="Rechercher…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              {view === "offers" && (
                <label>
                  Ville
                  <input
                    placeholder="Toutes les villes"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </label>
              )}
              <label>
                Statut
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <option value="">Tous</option>
                  {(view === "offers"
                    ? [
                        ["open", "Ouvertes"],
                        ["expired", "Expirées"],
                      ]
                    : view === "applications"
                      ? [
                          ["PENDING", "En attente"],
                          ["ACCEPTED", "Acceptées"],
                          ["REJECTED", "Refusées"],
                        ]
                      : [
                          ["PENDING", "En attente"],
                          ["VALIDATED", "Validées"],
                          ["REJECTED", "Refusées"],
                        ]
                  ).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              {view === "offers" && user.role === "COMPANY" && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={mine}
                    onChange={(e) => setMine(e.target.checked)}
                  />{" "}
                  Mes offres uniquement
                </label>
              )}
            </div>
          )}
          {view === "offers" && (
            <>
              <p className="count">{displayedOffers.length} offre(s)</p>
              <div className="offer-grid">
                {displayedOffers.map((o) => {
                  const applied = applications.some((a) => a.offer_id === o.id);
                  const expired = o.deadline < today();
                  return (
                    <article className="offer" key={o.id}>
                      <div className="offer-top">
                        <div className="company-icon">
                          {o.company_name.slice(0, 2).toUpperCase()}
                        </div>
                        <Badge status={expired ? "EXPIRED" : "OPEN"} />
                      </div>
                      <h2>{o.title}</h2>
                      <p className="company">
                        {o.company_name} · {o.location}
                      </p>
                      <p className="description">{o.description}</p>
                      <p className="deadline">
                        Date limite : {dateLabel(o.deadline)}
                      </p>
                      <div className="actions">
                        {user.role === "STUDENT" && (
                          <button
                            className="primary"
                            disabled={busy || applied || expired}
                            onClick={() =>
                              act(
                                "applications",
                                "POST",
                                { offerId: o.id },
                                "Candidature envoyée.",
                              )
                            }
                          >
                            {applied
                              ? "Déjà postulée"
                              : expired
                                ? "Offre expirée"
                                : "Postuler"}
                          </button>
                        )}
                        {user.role === "COMPANY" &&
                          o.company_id === user.id && (
                            <>
                              <button
                                className="secondary"
                                disabled={busy}
                                onClick={() => setEditor(o)}
                              >
                                Modifier
                              </button>
                              <button
                                className="danger"
                                disabled={busy}
                                onClick={() => {
                                  if (window.confirm("Supprimer cette offre ?"))
                                    void act(
                                      "offers/" + o.id,
                                      "DELETE",
                                      undefined,
                                      "Offre supprimée.",
                                    );
                                }}
                              >
                                Supprimer
                              </button>
                            </>
                          )}
                      </div>
                    </article>
                  );
                })}
              </div>
              {!displayedOffers.length && (
                <div className="empty">
                  Aucune offre ne correspond à votre recherche.
                </div>
              )}
            </>
          )}
          {view === "applications" && (
            <section className="panel list-panel">
              <p className="count">
                {applications.filter(activityMatches).length} candidature(s)
              </p>
              {applications.filter(activityMatches).map((a) => {
                const c = conventions.find((c) => c.application_id === a.id);
                return (
                  <article className="activity" key={a.id}>
                    <div>
                      <h2>{a.offer_title}</h2>
                      <p>
                        {a.company_name} · {a.location}
                      </p>
                      {user.role !== "STUDENT" && (
                        <p>
                          {a.student_name} · {a.student_email}
                        </p>
                      )}
                      <small>Candidature n°{a.id}</small>
                    </div>
                    <Badge status={a.status} />
                    <div className="actions">
                      {user.role === "COMPANY" && a.status === "PENDING" && (
                        <>
                          <button
                            className="primary"
                            disabled={busy}
                            onClick={() =>
                              act(
                                "applications/" + a.id + "/status",
                                "PATCH",
                                { status: "ACCEPTED" },
                                "Candidature acceptée.",
                              )
                            }
                          >
                            Accepter
                          </button>
                          <button
                            className="danger"
                            disabled={busy}
                            onClick={() => {
                              if (confirm("Refuser cette candidature ?"))
                                void act(
                                  "applications/" + a.id + "/status",
                                  "PATCH",
                                  { status: "REJECTED" },
                                  "Candidature refusée.",
                                );
                            }}
                          >
                            Refuser
                          </button>
                        </>
                      )}
                      {user.role === "STUDENT" &&
                        a.status === "ACCEPTED" &&
                        (c ? (
                          <button
                            className="secondary"
                            onClick={() => go("conventions")}
                          >
                            Convention : {statusLabels[c.status]}
                          </button>
                        ) : (
                          <button
                            className="primary"
                            disabled={busy}
                            onClick={() =>
                              act(
                                "conventions",
                                "POST",
                                { applicationId: a.id },
                                "Convention demandée.",
                              )
                            }
                          >
                            Demander la convention
                          </button>
                        ))}
                    </div>
                  </article>
                );
              })}
              {!applications.filter(activityMatches).length && (
                <div className="empty">Aucune candidature à afficher.</div>
              )}
            </section>
          )}
          {view === "conventions" && (
            <section className="panel list-panel">
              <p className="count">
                {conventions.filter(activityMatches).length} convention(s)
              </p>
              {conventions.filter(activityMatches).map((c) => (
                <article className="activity" key={c.id}>
                  <div>
                    <h2>{c.offer_title}</h2>
                    <p>
                      {c.student_name} · {c.company_name} · {c.location}
                    </p>
                    <small>
                      Convention n°{c.id} · Candidature n°{c.application_id}
                    </small>
                  </div>
                  <Badge status={c.status} />
                  <div className="actions">
                    {user.role === "ADMIN" && c.status === "PENDING" && (
                      <>
                        <button
                          className="primary"
                          disabled={busy}
                          onClick={() =>
                            act(
                              "conventions/" + c.id + "/status",
                              "PATCH",
                              { status: "VALIDATED" },
                              "Convention validée.",
                            )
                          }
                        >
                          Valider
                        </button>
                        <button
                          className="danger"
                          disabled={busy}
                          onClick={() => {
                            if (confirm("Refuser cette convention ?"))
                              void act(
                                "conventions/" + c.id + "/status",
                                "PATCH",
                                { status: "REJECTED" },
                                "Convention refusée.",
                              );
                          }}
                        >
                          Refuser
                        </button>
                      </>
                    )}
                    {c.status === "VALIDATED" && (
                      <button className="secondary" onClick={() => setPrint(c)}>
                        Voir le récapitulatif
                      </button>
                    )}
                  </div>
                </article>
              ))}
              {!conventions.filter(activityMatches).length && (
                <div className="empty">Aucune convention à afficher.</div>
              )}
            </section>
          )}
        </div>
      </main>
      {editor && (
        <div className="overlay">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-title"
            className="modal"
          >
            <div className="modal-header">
              <h2 id="edit-title">
                {editor === "new" ? "Publier une offre" : "Modifier l’offre"}
              </h2>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => setEditor(null)}
              >
                Fermer
              </button>
            </div>
            <form className="form" onSubmit={saveOffer}>
              <fieldset disabled={busy}>
                <Field
                  label="Intitulé du stage"
                  name="title"
                  maxLength={150}
                  value={editor === "new" ? "" : editor.title}
                />
                <Field
                  label="Ville / lieu"
                  name="location"
                  maxLength={100}
                  value={editor === "new" ? "" : editor.location}
                />
                <label>
                  Description
                  <textarea
                    required
                    name="description"
                    maxLength={16000}
                    rows={5}
                    defaultValue={editor === "new" ? "" : editor.description}
                  />
                </label>
                <Field
                  label="Date limite"
                  name="deadline"
                  type="date"
                  min={today()}
                  value={editor === "new" ? "" : editor.deadline}
                />
                {banner}
                <button className="primary wide">
                  {busy ? "Enregistrement…" : "Enregistrer"}
                </button>
              </fieldset>
            </form>
          </section>
        </div>
      )}
      {print && (
        <div className="overlay print-overlay">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="print-title"
            className="modal print-document"
          >
            <div className="modal-header">
              <h2 id="print-title">Récapitulatif de convention</h2>
              <button
                className="secondary no-print"
                onClick={() => setPrint(null)}
              >
                Fermer
              </button>
            </div>
            <Badge status={print.status} />
            <dl>
              <dt>Référence</dt>
              <dd>SC-{print.id}</dd>
              <dt>Étudiant</dt>
              <dd>{print.student_name}</dd>
              <dt>Entreprise</dt>
              <dd>{print.company_name}</dd>
              <dt>Stage</dt>
              <dd>{print.offer_title}</dd>
              <dt>Lieu</dt>
              <dd>{print.location}</dd>
            </dl>
            <p>
              Ce récapitulatif atteste du statut enregistré sur la plateforme.
              Il ne remplace pas une convention officielle signée.
            </p>
            <button className="primary no-print" onClick={() => window.print()}>
              Imprimer / Enregistrer en PDF
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
