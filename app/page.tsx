"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
const btn = "rounded bg-blue-600 px-3 py-1 text-white hover:bg-blue-700";
export default function Home() {
  const [user, U] = useState<any>(null),
    [data, D] = useState<any[]>([]),
    [msg, M] = useState(""),
    [view, V] = useState("offers");
  async function api(
    path: string,
    method = "GET",
    body?: any,
    token = user?.token,
  ) {
    const r = await fetch("/api/" + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + (token || ""),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const j = await r.json();
    if (!r.ok) throw Error(j.error || "Request failed");
    return j;
  }
  async function load(v: string, token = user?.token) {
    try {
      D(await api(v, "GET", undefined, token));
      V(v);
      M("");
    } catch (e: any) {
      M(e.message);
    }
  }
  async function act(path: string, body: any, method = "POST") {
    try {
      await api(path, method, body);
      await load(view);
      M("Opération réussie");
    } catch (e: any) {
      M(e.message);
    }
  }
  const field = (name: string, type = "text") => (
    <input
      required
      name={name}
      type={type}
      placeholder={name}
      className="border rounded p-2 block mb-2 w-full"
    />
  );
  return (
    <main className="max-w-4xl mx-auto p-8 space-y-4">
      <h1 className="text-3xl font-bold">Stage Platform</h1>
      {msg && <p className="rounded bg-yellow-100 p-2 text-sm">{msg}</p>}
      {!user ? (
        <>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const u = await api(
                  "auth/login",
                  "POST",
                  Object.fromEntries(new FormData(e.currentTarget)),
                );
                U(u);
                await load("offers", u.token);
              } catch (e: any) {
                M(e.message);
              }
            }}
          >
            {field("email", "email")}
            {field("password", "password")}
            <button className={btn}>Connexion</button>
          </form>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api(
                  "auth/register",
                  "POST",
                  Object.fromEntries(new FormData(e.currentTarget)),
                );
                M("Compte créé : connectez-vous");
              } catch (e: any) {
                M(e.message);
              }
            }}
          >
            {field("name")}
            {field("email", "email")}
            {field("password", "password")}
            <select name="role">
              <option>STUDENT</option>
              <option>COMPANY</option>
            </select>{" "}
            <button className={btn}>Inscription</button>
          </form>
        </>
      ) : (
        <>
          <p>
            {user.name} · {user.role}
          </p>
          <button className={btn}
            onClick={() => {
              U(null);
              D([]);
            }}
          >
            Déconnexion
          </button>
          <nav className="flex gap-4">
            {["offers", "applications", "conventions"].map((v) => (
              <button className={btn} key={v} onClick={() => load(v)}>{({ offers: "Offres", applications: "Candidatures", conventions: "Conventions" } as any)[v]}</button>
            ))}
          </nav>
          {user.role === "COMPANY" && view === "offers" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                act(
                  "offers",
                  Object.fromEntries(new FormData(e.currentTarget)),
                );
              }}
            >
              {field("title")}
              {field("description")}
              {field("location")}
              {field("deadline", "date")}
              <button className={btn}>Publier</button>
            </form>
          )}
          {data.map((x) => (
            <article key={x.id} className="border rounded p-4 space-y-2">
              <h2 className="font-bold">
                {x.title} #{x.id}
              </h2>
              <p>
                {x.description} {x.location} {x.status}
              </p>
              {view === "offers" && user.role === "STUDENT" && (
                <button className={btn} onClick={() => act("applications", { offerId: x.id })}>
                  Postuler
                </button>
              )}
              {view === "applications" &&
                user.role === "COMPANY" &&
                x.status === "PENDING" &&
                ["ACCEPTED", "REJECTED"].map((s) => (
                  <button className={btn}
                    key={s}
                    onClick={() =>
                      act(
                        "applications/" + x.id + "/status",
                        { status: s },
                        "PATCH",
                      )
                    }
                  >
                    {s}{" "}
                  </button>
                ))}
              {view === "applications" &&
                user.role === "STUDENT" &&
                x.status === "ACCEPTED" && (
                  <button className={btn}
                    onClick={() => act("conventions", { applicationId: x.id })}
                  >
                    Créer convention
                  </button>
                )}
              {view === "conventions" &&
                user.role === "ADMIN" &&
                ["VALIDATED", "REJECTED"].map((s) => (
                  <button className={btn}
                    key={s}
                    onClick={() =>
                      act(
                        "conventions/" + x.id + "/status",
                        { status: s },
                        "PATCH",
                      )
                    }
                  >
                    {s}{" "}
                  </button>
                ))}
            </article>
          ))}
        </>
      )}
    </main>
  );
}
