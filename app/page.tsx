'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, type FormEvent } from 'react';

const STATUS: Record<string, { label: string; cls: string }> = {
  PENDING: { label: 'En attente', cls: 'bg-amber-100 text-amber-800' },
  ACCEPTED: { label: 'Acceptée', cls: 'bg-emerald-100 text-emerald-800' },
  VALIDATED: { label: 'Validée', cls: 'bg-emerald-100 text-emerald-800' },
  REJECTED: { label: 'Refusée', cls: 'bg-rose-100 text-rose-800' },
};

const ROLES: Record<string, { label: string; title: string; text: string }> = {
  STUDENT: {
    label: 'Étudiant',
    title: 'Espace étudiant',
    text: 'Consultez les offres, postulez et créez votre convention une fois acceptée.',
  },
  COMPANY: {
    label: 'Entreprise',
    title: 'Espace entreprise',
    text: 'Publiez vos offres et répondez aux candidatures reçues.',
  },
  ADMIN: {
    label: 'Administrateur',
    title: 'Espace administration',
    text: 'Validez ou refusez les conventions de stage.',
  },
};

const TABS: [string, string][] = [
  ['offers', 'Offres'],
  ['applications', 'Candidatures'],
  ['conventions', 'Conventions'],
];

const ERRORS: Record<string, string> = {
  'Invalid login': 'Adresse e-mail ou mot de passe incorrect.',
  'Invalid registration': 'Inscription refusée : vérifiez les champs (mot de passe de 8 caractères minimum).',
  'Already exists': 'Cette action a déjà été effectuée.',
  Unauthorized: 'Session expirée : reconnectez-vous.',
  'Missing fields': 'Tous les champs sont obligatoires.',
  'Request failed': 'La requête a échoué : réessayez.',
};

const input =
  'mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600';
const btn =
  'inline-flex items-center justify-center rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2';
const btnGhost =
  'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-600';
const btnSm = 'rounded-lg px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition focus:outline-none focus:ring-2 focus:ring-offset-2';

// Image de fond intégrée (SVG) : aucun fichier externe, fonctionne hors ligne et dans Kubernetes.
const SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900'>" +
  "<defs>" +
  "<linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#0b1f2e'/><stop offset='.55' stop-color='#0f3d4a'/><stop offset='1' stop-color='#0f766e'/></linearGradient>" +
  "<radialGradient id='r' cx='.5' cy='.5' r='.5'><stop offset='0' stop-color='#5eead4' stop-opacity='.35'/><stop offset='1' stop-color='#5eead4' stop-opacity='0'/></radialGradient>" +
  "<pattern id='p' width='48' height='48' patternUnits='userSpaceOnUse'><path d='M48 0H0V48' fill='none' stroke='#ffffff' stroke-opacity='.05'/></pattern>" +
  "</defs>" +
  "<rect width='1600' height='900' fill='url(#g)'/>" +
  "<rect width='1600' height='900' fill='url(#p)'/>" +
  "<circle cx='1250' cy='180' r='440' fill='url(#r)'/>" +
  "<circle cx='180' cy='840' r='360' fill='url(#r)'/>" +
  "<g fill='none' stroke='#ffffff' stroke-opacity='.09'><circle cx='1250' cy='180' r='150'/><circle cx='1250' cy='180' r='260'/><circle cx='1250' cy='180' r='380'/><circle cx='1250' cy='180' r='510'/></g>" +
  "</svg>";
const bgStyle = {
  backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(SVG)}")`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
};

function Field({ label, name, type = 'text', hint, minLength }: any) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input required name={name} type={type} minLength={minLength} className={input} />
      {hint && <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}
    </label>
  );
}

function Banner({ text, ok }: { text: string; ok: boolean }) {
  return (
    <div
      role="status"
      className={`rounded-lg border px-4 py-3 text-sm ${
        ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'
      }`}
    >
      {text}
    </div>
  );
}

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [data, setData] = useState<any[]>([]);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [view, setView] = useState('offers');
  const [mode, setMode] = useState<'login' | 'register'>('login');

  async function api(path: string, method = 'GET', body?: any, token = user?.token) {
    const r = await fetch('/api/' + path, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || '') },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const j = await r.json();
    if (!r.ok) throw Error(j.error || 'Request failed');
    return j;
  }

  const fail = (e: any) => setMsg({ text: ERRORS[e.message] || e.message, ok: false });

  async function load(v: string, token = user?.token) {
    try {
      setData(await api(v, 'GET', undefined, token));
      setView(v);
      setMsg(null);
    } catch (e: any) {
      fail(e);
    }
  }

  async function act(path: string, body: any, method = 'POST') {
    try {
      await api(path, method, body);
      await load(view);
      setMsg({ text: 'Opération réussie.', ok: true });
      return true;
    } catch (e: any) {
      fail(e);
      return false;
    }
  }

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      const u = await api('auth/login', 'POST', Object.fromEntries(new FormData(e.currentTarget)));
      setUser(u);
      await load(u.role === 'ADMIN' ? 'conventions' : 'offers', u.token);
    } catch (err: any) {
      fail(err);
    }
  }

  async function register(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      await api('auth/register', 'POST', Object.fromEntries(new FormData(form)));
      setMode('login');
      setMsg({ text: 'Compte créé : vous pouvez vous connecter.', ok: true });
    } catch (err: any) {
      fail(err);
    }
  }

  async function publish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await act('offers', Object.fromEntries(new FormData(form)))) form.reset();
  }

  function logout() {
    setUser(null);
    setData([]);
    setMsg(null);
    setView('offers');
    setMode('login');
  }

  return (
    <div
      className={user ? 'min-h-screen bg-slate-50 text-slate-900' : 'min-h-screen text-white'}
      style={user ? undefined : bgStyle}
    >
      <header className={user ? 'border-b border-slate-200 bg-white' : 'border-b border-white/10'}>
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold ${
                user ? 'bg-teal-700 text-white' : 'bg-white text-teal-800'
              }`}
            >
              SP
            </div>
            <span className="text-lg font-semibold tracking-tight">Stage Platform</span>
          </div>
          {user && (
            <div className="flex items-center gap-4">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-slate-500">{ROLES[user.role]?.label}</p>
              </div>
              <button type="button" className={btnGhost} onClick={logout}>
                Déconnexion
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        {!user ? (
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <section>
              <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
                Trouvez le stage qui vous correspond, sans paperasse.
              </h1>
              <p className="mt-5 max-w-md text-lg text-slate-200">
                Les entreprises publient leurs offres, les étudiants postulent, l’administration valide les conventions.
                Tout se suit au même endroit.
              </p>
              <ul className="mt-8 space-y-4">
                {[
                  ['Étudiants', 'consultez les offres, postulez et créez votre convention.'],
                  ['Entreprises', 'publiez vos offres et acceptez les candidatures.'],
                  ['Administration', 'validez les conventions de stage.'],
                ].map(([t, d]) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-teal-300" />
                    <p className="text-sm text-slate-200">
                      <span className="font-semibold text-white">{t}</span>, {d}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-900 shadow-2xl">
              <div className="mb-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm font-medium">
                {(['login', 'register'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMode(m);
                      setMsg(null);
                    }}
                    className={`rounded-md py-2 transition ${
                      mode === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {m === 'login' ? 'Connexion' : 'Inscription'}
                  </button>
                ))}
              </div>
              {msg && (
                <div className="mb-4">
                  <Banner {...msg} />
                </div>
              )}
              {mode === 'login' ? (
                <form onSubmit={login} className="space-y-4">
                  <Field label="Adresse e-mail" name="email" type="email" />
                  <Field label="Mot de passe" name="password" type="password" />
                  <button className={`${btn} w-full`}>Se connecter</button>
                </form>
              ) : (
                <form onSubmit={register} className="space-y-4">
                  <Field label="Nom complet" name="name" />
                  <Field label="Adresse e-mail" name="email" type="email" />
                  <Field label="Mot de passe" name="password" type="password" minLength={8} hint="8 caractères minimum." />
                  <label className="block text-sm font-medium text-slate-700">
                    Je suis
                    <select name="role" className={input}>
                      <option value="STUDENT">Étudiant</option>
                      <option value="COMPANY">Entreprise</option>
                    </select>
                  </label>
                  <button className={`${btn} w-full`}>Créer mon compte</button>
                </form>
              )}
            </section>
          </div>
        ) : (
          <div className="space-y-6">
            <section className="rounded-2xl px-8 py-8 text-white shadow-sm" style={bgStyle}>
              <h1 className="text-2xl font-bold tracking-tight">{ROLES[user.role]?.title}</h1>
              <p className="mt-1 max-w-xl text-slate-200">{ROLES[user.role]?.text}</p>
            </section>

            <nav className="flex gap-1 border-b border-slate-200">
              {TABS.map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => load(v)}
                  className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition ${
                    view === v
                      ? 'border-teal-700 text-teal-700'
                      : 'border-transparent text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {l}
                </button>
              ))}
            </nav>

            {msg && <Banner {...msg} />}

            {user.role === 'COMPANY' && view === 'offers' && (
              <form onSubmit={publish} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-semibold">Publier une offre</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Titre du stage" name="title" />
                  <Field label="Lieu" name="location" />
                </div>
                <label className="block text-sm font-medium text-slate-700">
                  Description
                  <textarea required name="description" rows={3} className={input} />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Date limite de candidature" name="deadline" type="date" />
                </div>
                <button className={btn}>Publier l’offre</button>
              </form>
            )}

            <h2 className="text-lg font-semibold">
              {TABS.find((t) => t[0] === view)?.[1]} <span className="font-normal text-slate-400">({data.length})</span>
            </h2>

            {data.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                Rien à afficher pour le moment.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {data.map((x) => (
                  <article
                    key={x.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-semibold text-slate-900">{x.title}</h3>
                        {x.status && (
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS[x.status]?.cls}`}
                          >
                            {STATUS[x.status]?.label}
                          </span>
                        )}
                      </div>
                      {view === 'offers' ? (
                        <>
                          <p className="text-sm text-slate-600">{x.description}</p>
                          <p className="text-xs text-slate-500">
                            {x.location}, candidatures jusqu’au {String(x.deadline).slice(0, 10)}
                          </p>
                        </>
                      ) : (
                        <p className="text-xs text-slate-500">
                          {view === 'applications' ? 'Candidature' : 'Convention'} n°{x.id}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {view === 'offers' && user.role === 'STUDENT' && (
                        <button
                          className={`${btnSm} bg-teal-700 hover:bg-teal-800 focus:ring-teal-600`}
                          onClick={() => act('applications', { offerId: x.id })}
                        >
                          Postuler
                        </button>
                      )}
                      {view === 'applications' && user.role === 'COMPANY' && x.status === 'PENDING' && (
                        <>
                          <button
                            className={`${btnSm} bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-600`}
                            onClick={() => act('applications/' + x.id + '/status', { status: 'ACCEPTED' }, 'PATCH')}
                          >
                            Accepter
                          </button>
                          <button
                            className={`${btnSm} bg-rose-600 hover:bg-rose-700 focus:ring-rose-600`}
                            onClick={() => act('applications/' + x.id + '/status', { status: 'REJECTED' }, 'PATCH')}
                          >
                            Refuser
                          </button>
                        </>
                      )}
                      {view === 'applications' && user.role === 'STUDENT' && x.status === 'ACCEPTED' && (
                        <button
                          className={`${btnSm} bg-teal-700 hover:bg-teal-800 focus:ring-teal-600`}
                          onClick={() => act('conventions', { applicationId: x.id })}
                        >
                          Créer la convention
                        </button>
                      )}
                      {view === 'conventions' && user.role === 'ADMIN' && x.status === 'PENDING' && (
                        <>
                          <button
                            className={`${btnSm} bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-600`}
                            onClick={() => act('conventions/' + x.id + '/status', { status: 'VALIDATED' }, 'PATCH')}
                          >
                            Valider
                          </button>
                          <button
                            className={`${btnSm} bg-rose-600 hover:bg-rose-700 focus:ring-rose-600`}
                            onClick={() => act('conventions/' + x.id + '/status', { status: 'REJECTED' }, 'PATCH')}
                          >
                            Refuser
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className={`py-8 text-center text-xs ${user ? 'text-slate-500' : 'text-slate-300'}`}>Stage Platform, projet DevOps II</footer>
    </div>
  );
}
