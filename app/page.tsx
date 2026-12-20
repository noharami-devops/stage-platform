'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, type FormEvent } from 'react';
import { GraduationCap, Building2, ShieldCheck, BriefcaseBusiness, FileText, Users, Search, MapPin, Calendar, LogOut, ArrowRight } from 'lucide-react';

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
  'mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600';
const btn =
  'inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2';
const btnGhost =
  'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-600';
const btnSm = 'rounded-lg px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition focus:outline-none focus:ring-2 focus:ring-offset-2';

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
  const [query, setQuery] = useState('');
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
      setQuery('');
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
    setQuery('');
    setMode('login');
  }

  const filtered = data.filter(x => [x.title, x.location, x.description, STATUS[x.status]?.label, x.id].some(v => String(v ?? '').toLowerCase().includes(query.trim().toLowerCase())));
  const tabIcons = { offers: BriefcaseBusiness, applications: Users, conventions: FileText };
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-2.5 text-white"><GraduationCap size={25}/></div>
            <span className="text-xl font-bold tracking-tight">Stage<span className="text-blue-600">Connect</span></span>
          </div>
          {user ? <div className="flex items-center gap-3"><div className="text-right"><p className="text-sm font-semibold">{user.name}</p><p className="text-xs text-slate-500">{ROLES[user.role]?.label}</p></div><button type="button" className={btnGhost} onClick={logout}><LogOut size={16} className="inline mr-1"/> Déconnexion</button></div> : <a href="#auth" className={btn}>Mon espace <ArrowRight size={16} className="ml-2"/></a>}
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 lg:py-12">
        {!user ? (
          <div className="space-y-10 animate-fade-in">
            <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-center">
              <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-blue-800 p-8 text-white sm:p-12">
                <p className="mb-6 inline-block rounded-full border border-blue-400/40 bg-blue-400/10 px-4 py-2 text-xs font-semibold tracking-widest text-blue-200">VOTRE AVENIR COMMENCE ICI</p>
                <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Trouvez le stage qui <span className="text-teal-300">révèle votre potentiel.</span></h1>
                <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-200">Étudiants, entreprises et administration : retrouvez vos offres, candidatures et conventions dans un seul espace.</p>
                <div className="mt-8 flex flex-wrap gap-3"><a href="#auth" onClick={() => {setMode('register'); setMsg(null);}} className="rounded-xl bg-white px-5 py-3 font-semibold text-blue-900">Créer un compte</a><a href="#auth" onClick={() => {setMode('login'); setMsg(null);}} className="rounded-xl border border-white/40 px-5 py-3 font-semibold">Se connecter</a></div>
              </section>
              <section id="auth" className="scroll-mt-28 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8">
                <p className="text-sm font-semibold text-blue-600">Bienvenue sur StageConnect</p>
                <h2 className="mt-2 mb-2 text-2xl font-bold">{mode === 'login' ? 'Accédez à votre espace' : 'Créez votre compte'}</h2>
                <p className="mb-6 text-sm text-slate-500">Votre parcours professionnel, en toute simplicité.</p>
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
            <section><h2 className="mb-5 text-center text-2xl font-bold">Une plateforme, trois espaces</h2><div className="grid gap-4 md:grid-cols-3">{[{Icon:GraduationCap,role:'STUDENT'},{Icon:Building2,role:'COMPANY'},{Icon:ShieldCheck,role:'ADMIN'}].map(({Icon,role}) => <article key={role} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="mb-4 inline-flex rounded-xl bg-blue-50 p-3 text-blue-600"><Icon size={26}/></div><h3 className="font-bold text-lg">{ROLES[role].title}</h3><p className="mt-2 text-sm leading-relaxed text-slate-600">{ROLES[role].text}</p></article>)}</div></section>
          </div>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
            <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-28">
              <p className="mb-4 px-3 text-xs font-bold uppercase tracking-widest text-slate-500">Mon espace</p>
              <nav className="flex flex-wrap gap-2 lg:flex-col">{TABS.map(([v,l]) => {const Icon = tabIcons[v as keyof typeof tabIcons]; return <button key={v} type="button" onClick={() => load(v)} aria-current={view === v ? 'page' : undefined} className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${view === v ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-blue-50'}`}><Icon size={19}/>{l}</button>;})}</nav>
            </aside>
            <div className="min-w-0 space-y-6 animate-fade-in">
            <section className="rounded-3xl bg-gradient-to-r from-slate-950 to-blue-800 p-7 text-white sm:p-9"><p className="text-sm text-blue-200">Bienvenue, {user.name}</p><h1 className="mt-2 text-3xl font-bold">{ROLES[user.role]?.title}</h1><p className="mt-3 max-w-xl text-slate-200">{ROLES[user.role]?.text}</p></section>
            <div className="grid gap-3 sm:grid-cols-3">{[{label:'Éléments chargés',value:data.length},{label:'En attente',value:data.filter(x=>x.status==='PENDING').length},{label:'Acceptés / validés',value:data.filter(x=>['ACCEPTED','VALIDATED'].includes(x.status)).length}].map(k=><div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">{k.label}</p><p className="mt-2 text-3xl font-bold text-blue-700">{k.value}</p><p className="mt-1 text-xs text-slate-500">Onglet actuel</p></div>)}</div>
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

            <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"><Search size={20} className="text-slate-400"/><input aria-label="Rechercher dans cet onglet" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher dans cet onglet..." className="w-full bg-transparent text-sm outline-none"/></label>
            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                {query ? 'Aucun résultat pour cette recherche.' : 'Rien à afficher pour le moment.'}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {filtered.map((x) => (
                  <article
                    key={x.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-md"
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
                            <MapPin size={14} className="inline mr-1"/>{x.location} <Calendar size={14} className="inline ml-2 mr-1"/>{String(x.deadline).slice(0, 10)}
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
                          className={`${btnSm} bg-blue-600 hover:bg-blue-700 focus:ring-blue-600`}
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
                          className={`${btnSm} bg-blue-600 hover:bg-blue-700 focus:ring-blue-600`}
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
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">StageConnect · Projet DevOps II</footer>
    </div>
  );
}