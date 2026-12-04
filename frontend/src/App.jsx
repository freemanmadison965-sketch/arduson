import { useEffect, useState } from "react";
import { Link, Route, Routes, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, BriefcaseBusiness, Building2, CheckCircle2, ChevronRight, DollarSign, Globe2, MapPin, Search, ShieldCheck, Users, X } from "lucide-react";
import { api, getErrorMessage } from "./api.js";

const categories = ["Technology", "Healthcare", "Education", "Finance", "Engineering", "NGO & Development"];

function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("jobconnect_user") || "null"); } catch { return null; }
  });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function signOut() {
    localStorage.removeItem("jobconnect_token");
    localStorage.removeItem("jobconnect_user");
    setUser(null);
    navigate("/");
  }
  const notify = (message) => { setNotice(message); setError(""); };
  const fail = (message) => { setError(message); setNotice(""); };

  return (
    <div className="min-h-screen bg-white text-slate-800">
      <header className="border-b border-slate-100 bg-white">
        <nav className="page-wrap flex h-[76px] items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-navy">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-white"><BriefcaseBusiness size={19} /></span>
            JobConnect<span className="text-accent">Africa</span>
          </Link>
          <div className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
            <Link to="/jobs" className="hover:text-accent">Find Jobs</Link>
            <a href="/#organizations" className="hover:text-accent">For employers</a>
            <a href="/#about" className="hover:text-accent">About</a>
          </div>
          <div className="flex items-center gap-3">
            {user ? <>
              <Link to="/dashboard" className="button button-outline !px-4 !py-2">Dashboard</Link>
              <button onClick={signOut} className="hidden text-sm font-bold text-slate-500 sm:block">Sign out</button>
            </> : <>
              <Link to="/login" className="hidden text-sm font-bold text-navy sm:block">Sign in</Link>
              <Link to="/register" className="button !px-4 !py-2">Get started</Link>
            </>}
          </div>
        </nav>
      </header>

      {(notice || error) && <div role="status" className={`page-wrap mt-4 rounded-lg px-4 py-3 text-sm ${error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
        <div className="flex items-center justify-between">{error || notice}<button aria-label="Dismiss" onClick={() => { setError(""); setNotice(""); }}><X size={17} /></button></div>
      </div>}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/jobs" element={<Jobs user={user} fail={fail} notify={notify} />} />
        <Route path="/jobs/:id" element={<JobDetails user={user} fail={fail} notify={notify} />} />
        <Route path="/login" element={<AuthForm mode="login" setUser={setUser} fail={fail} notify={notify} />} />
        <Route path="/register" element={<AuthForm mode="register" setUser={setUser} fail={fail} notify={notify} />} />
        <Route path="/forgot-password" element={<ForgotPassword fail={fail} notify={notify} />} />
        <Route path="/verify-email" element={<TokenAction action="verify-email" title="Verify your email" fail={fail} notify={notify} />} />
        <Route path="/reset-password" element={<TokenAction action="reset-password" title="Choose a new password" fail={fail} notify={notify} />} />
        <Route path="/dashboard" element={<Dashboard user={user} fail={fail} notify={notify} />} />
        <Route path="*" element={<main className="page-wrap py-24 text-center"><h1 className="text-3xl font-extrabold">Page not found</h1><Link className="mt-4 inline-block text-accent" to="/">Return home</Link></main>} />
      </Routes>
      <Footer />
    </div>
  );
}

function Home() {
  const [query, setQuery] = useState("");
  return <>
    <section className="hero">
      <div className="page-wrap grid min-h-[530px] items-center gap-12 py-16 lg:grid-cols-[1.05fr_.95fr]">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold text-orange-200"><Globe2 size={16} /> Careers without borders</span>
          <h1 className="mt-6 text-4xl font-black leading-tight text-white sm:text-5xl lg:text-6xl">Find work that <span className="text-orange-300">moves you.</span></h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-blue-100">Connect with purpose-driven employers and discover opportunities shaping the future of Africa.</p>
          <form onSubmit={(event) => { event.preventDefault(); window.location.href = `/jobs?q=${encodeURIComponent(query)}`; }} className="mt-9 flex max-w-xl rounded-xl bg-white p-2 shadow-xl">
            <Search className="ml-3 mt-3 text-slate-400" size={20} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} className="min-w-0 flex-1 px-3 py-2 text-sm outline-none" placeholder="Job title, skill or organization" aria-label="Search jobs" />
            <button className="button !px-5">Search</button>
          </form>
          <p className="mt-4 text-sm text-blue-100">Popular: <span className="font-bold text-white">Technology · Healthcare · Finance</span></p>
        </div>
        <div className="relative hidden min-h-[360px] lg:block">
          <div className="absolute right-8 top-8 h-[330px] w-[330px] rounded-full border border-white/15" />
          <div className="absolute right-16 top-16 h-[250px] w-[250px] rounded-full border border-white/15" />
          <div className="glass-card absolute right-0 top-24 w-[320px] rounded-2xl p-6">
            <div className="flex items-center justify-between"><div className="rounded-lg bg-orange-100 p-3 text-accent"><BriefcaseBusiness /></div><span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">Hiring now</span></div>
            <p className="mt-5 text-lg font-extrabold text-navy">Build your next chapter</p>
            <p className="mt-1 text-sm text-slate-500">Thousands of opportunities across the continent.</p>
            <div className="mt-5 flex -space-x-2">{["A","K","M","S"].map((item, index) => <span key={item} className={`avatar avatar-${index}`}>{item}</span>)}<span className="ml-4 self-center pl-4 text-xs font-bold text-slate-500">Growing together</span></div>
          </div>
          <div className="glass-card absolute bottom-7 left-2 flex items-center gap-3 rounded-xl p-4">
            <span className="rounded-lg bg-green-100 p-2 text-green-700"><CheckCircle2 size={22} /></span><span className="text-sm font-bold text-navy">Verified employers<br/><span className="font-normal text-slate-500">Trusted career partners</span></span>
          </div>
        </div>
      </div>
    </section>
    <section className="page-wrap py-14">
      <div className="grid gap-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:grid-cols-3">
        {[["Opportunities", "Across African markets", BriefcaseBusiness], ["Trusted organizations", "Employers verified by our team", ShieldCheck], ["Career community", "Candidates and changemakers", Users]].map(([title, text, Icon]) => <div key={title} className="flex items-center gap-4 p-3"><span className="rounded-xl bg-orange-50 p-3 text-accent"><Icon /></span><div><h3 className="font-extrabold text-navy">{title}</h3><p className="mt-1 text-sm text-slate-500">{text}</p></div></div>)}
      </div>
    </section>
    <section className="bg-mist py-16" id="categories">
      <div className="page-wrap">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Explore opportunities</p><h2 className="section-title">Find your place to grow</h2></div><Link to="/jobs" className="inline-flex items-center gap-2 font-bold text-accent">Browse all jobs <ArrowRight size={17} /></Link></div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{categories.map((category, index) => <Link key={category} to={`/jobs?category=${encodeURIComponent(category)}`} className="category-card"><span className="rounded-xl bg-orange-50 p-3 text-accent">{category === "Finance" ? <DollarSign size={21} /> : <BriefcaseBusiness size={21} />}</span><div className="flex-1"><h3 className="font-bold text-navy">{category}</h3><p className="mt-1 text-sm text-slate-500">{["People-first work","Make an impact","Build what's next"][index % 3]}</p></div><ChevronRight size={18} className="text-slate-400" /></Link>)}</div>
      </div>
    </section>
    <section id="organizations" className="page-wrap grid gap-10 py-16 md:grid-cols-2 md:items-center">
      <div><p className="eyebrow">For organizations</p><h2 className="section-title">Meet the people who will shape your future.</h2><p className="mt-4 leading-7 text-slate-500">Reach a diverse community of skilled professionals. Verified organizations can publish roles, review applications and manage their recruitment pipeline in one place.</p><Link to="/register" className="button mt-6 inline-flex">Create an employer account <ArrowRight size={17} /></Link></div>
      <div className="rounded-2xl bg-navy p-8 text-white"><Building2 size={32} className="text-orange-300" /><h3 className="mt-5 text-2xl font-extrabold">Better hiring starts with a connection.</h3><p className="mt-3 leading-7 text-blue-100">Set up your organization profile and submit it for verification to unlock job posting.</p></div>
    </section>
    <section id="about" className="bg-orange-50 py-10"><div className="page-wrap flex flex-wrap items-center justify-between gap-5"><div><p className="eyebrow">Our mission</p><h2 className="text-2xl font-extrabold text-navy">Opportunity should travel further.</h2></div><p className="max-w-xl leading-7 text-slate-600">JobConnect Africa brings employers and job seekers together through a trusted, accessible recruitment experience.</p></div></section>
  </>;
}

function Jobs({ user, fail, notify }) {
  const [params, setParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(params.get("q") || "");
  const [country, setCountry] = useState(params.get("country") || "");
  useEffect(() => {
    setLoading(true);
    api.get("/jobs", { params: Object.fromEntries(params.entries()) })
      .then(({ data }) => setJobs(data.jobs))
      .catch((error) => fail(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [params.toString()]);
  return <main className="page-wrap min-h-[65vh] py-12">
    <p className="eyebrow">Find your next move</p><h1 className="section-title">Explore open roles</h1><p className="mt-2 text-slate-500">Discover opportunities from verified organizations across Africa.</p>
    <form className="mt-7 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_220px_auto]" onSubmit={(event) => { event.preventDefault(); const next = new URLSearchParams(); if(query) next.set("q", query); if(country) next.set("country", country); setParams(next); }}>
      <input className="field" placeholder="Role or organization" value={query} onChange={(event) => setQuery(event.target.value)} />
      <input className="field" placeholder="Country" value={country} onChange={(event) => setCountry(event.target.value)} />
      <button className="button"><Search size={17} /> Search</button>
    </form>
    {loading ? <p className="py-12 text-center text-slate-500">Loading opportunities...</p> : jobs.length === 0 ? <div className="py-16 text-center"><BriefcaseBusiness className="mx-auto text-slate-300" size={36}/><h2 className="mt-3 font-bold">No matching roles yet</h2><p className="mt-1 text-sm text-slate-500">Try another search or check back soon.</p></div> : <div className="mt-7 grid gap-4">{jobs.map((job) => <JobCard key={job.id} job={job} user={user} fail={fail} notify={notify} />)}</div>}
  </main>;
}

function JobCard({ job }) {
  return <Link to={`/jobs/${job.id}`} className="job-card group">
    <div className="grid h-12 w-12 place-items-center rounded-xl bg-orange-50 text-accent"><Building2 /></div>
    <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-extrabold text-navy group-hover:text-accent">{job.title}</h2><span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-bold capitalize text-green-700">{job.workplace}</span></div><p className="mt-1 text-sm font-semibold text-slate-600">{job.organization}</p><div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500"><span className="inline-flex items-center gap-1"><MapPin size={15}/>{job.location}, {job.country}</span><span className="capitalize">{job.employment_type?.replace("-", " ")}</span>{job.category && <span>{job.category}</span>}</div></div>
    <ArrowRight className="hidden text-slate-400 group-hover:text-accent sm:block" />
  </Link>;
}

function JobDetails({ user, fail, notify }) {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [coverLetter, setCoverLetter] = useState("");
  const [cvId, setCvId] = useState("");
  const [cvName, setCvName] = useState("");
  const [uploading, setUploading] = useState(false);
  useEffect(() => { api.get(`/jobs/${id}`).then(({ data }) => setJob(data.job)).catch((error) => fail(getErrorMessage(error))).finally(() => setLoading(false)); }, [id]);
  async function uploadCv(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!user || user.role !== "seeker") {
      fail("Sign in with a job seeker account to attach a CV.");
      event.target.value = "";
      return;
    }
    const body = new FormData();
    body.append("file", file);
    setUploading(true);
    try {
      const { data } = await api.post("/uploads", body);
      setCvId(data.file.id);
      setCvName(data.file.name);
      notify("CV uploaded and ready to attach.");
    } catch (error) { fail(getErrorMessage(error)); }
    finally { setUploading(false); event.target.value = ""; }
  }
  async function apply() {
    if (!user) return window.location.assign("/login");
    if (user.role !== "seeker") return fail("Only job seeker accounts can apply.");
    try { await api.post(`/applications/${id}`, { coverLetter, ...(cvId ? { cvId } : {}) }); notify("Your application has been submitted."); }
    catch (error) { fail(getErrorMessage(error)); }
  }
  if (loading) return <main className="page-wrap py-16">Loading job details...</main>;
  if (!job) return <main className="page-wrap py-16">This job could not be found.</main>;
  return <main className="page-wrap grid gap-8 py-12 lg:grid-cols-[1fr_320px]">
    <section><Link to="/jobs" className="text-sm font-bold text-accent">← Back to jobs</Link><div className="mt-7 rounded-2xl border border-slate-100 p-7"><p className="eyebrow">{job.category || "Opportunity"}</p><h1 className="mt-2 text-3xl font-black text-navy">{job.title}</h1><p className="mt-2 font-bold text-slate-600">{job.organization}</p><div className="mt-5 flex flex-wrap gap-3 text-sm text-slate-500"><span>{job.location}, {job.country}</span><span>·</span><span className="capitalize">{job.employment_type?.replace("-", " ")}</span><span>·</span><span className="capitalize">{job.workplace}</span></div><hr className="my-7"/><h2 className="text-xl font-extrabold text-navy">About the role</h2><p className="mt-3 whitespace-pre-line leading-7 text-slate-600">{job.description}</p>{job.responsibilities && <><h2 className="mt-7 text-xl font-extrabold text-navy">Responsibilities</h2><p className="mt-3 whitespace-pre-line leading-7 text-slate-600">{job.responsibilities}</p></>}{job.qualifications && <><h2 className="mt-7 text-xl font-extrabold text-navy">Qualifications</h2><p className="mt-3 whitespace-pre-line leading-7 text-slate-600">{job.qualifications}</p></>}</div></section>
    <aside className="h-fit rounded-2xl bg-mist p-6"><h2 className="text-lg font-extrabold text-navy">Apply for this role</h2><p className="mt-2 text-sm text-slate-500">Application deadline: {new Date(job.deadline).toLocaleDateString()}</p><label className="form-label">Attach your CV<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={uploadCv} className="field file:mr-2 file:border-0 file:bg-white file:px-2 file:py-1 file:font-bold" /></label>{uploading && <p className="mt-2 text-xs text-slate-500">Uploading your CV...</p>}{cvName && <p className="mt-2 break-all text-xs text-green-700">Attached: {cvName}</p>}<label className="form-label">Cover letter<textarea className="field min-h-32 w-full" value={coverLetter} onChange={(event) => setCoverLetter(event.target.value)} placeholder="Introduce yourself and explain your interest..." /></label><button onClick={apply} disabled={uploading} className="button mt-4 w-full disabled:opacity-50">Submit application</button><p className="mt-3 text-center text-xs text-slate-500">You need a verified job seeker account to apply.</p></aside>
  </main>;
}

function AuthForm({ mode, setUser, fail, notify }) {
  const [role, setRole] = useState("seeker");
  const navigate = useNavigate();
  const register = mode === "register";
  async function submit(event) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (register) {
        const { data } = await api.post("/auth/register", {
          fullName: form.fullName, email: form.email, password: form.password, role,
          ...(role === "employer" ? { organizationName: form.organizationName } : {})
        });
        notify(data.message);
        navigate("/login");
      } else {
        const { data } = await api.post("/auth/login", { email: form.email, password: form.password });
        localStorage.setItem("jobconnect_token", data.token);
        localStorage.setItem("jobconnect_user", JSON.stringify(data.user));
        setUser(data.user);
        navigate("/dashboard");
      }
    } catch (error) { fail(getErrorMessage(error)); }
  }
  return <main className="page-wrap flex min-h-[70vh] items-center justify-center py-12"><form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-8 shadow-lg">
    <p className="eyebrow">{register ? "Start your next chapter" : "Welcome back"}</p><h1 className="mt-1 text-3xl font-black text-navy">{register ? "Create your account" : "Sign in"}</h1><p className="mt-2 text-sm text-slate-500">{register ? "Join a community building the future of work." : "Continue to your JobConnect Africa dashboard."}</p>
    {register && <><div className="mt-6 grid grid-cols-2 rounded-lg bg-mist p-1">{["seeker","employer"].map((value) => <button type="button" onClick={() => setRole(value)} key={value} className={`rounded-md py-2 text-sm font-bold capitalize ${role === value ? "bg-white text-navy shadow-sm" : "text-slate-500"}`}>{value === "seeker" ? "Job seeker" : "Employer"}</button>)}</div><label className="form-label">Full name<input name="fullName" required className="field" autoComplete="name" /></label>{role === "employer" && <label className="form-label">Organization name<input name="organizationName" required className="field" /></label>}</>}
    <label className="form-label">Email address<input name="email" required type="email" className="field" autoComplete="email" /></label>
    <label className="form-label">Password<input name="password" required type="password" minLength={register ? 10 : 1} className="field" autoComplete={register ? "new-password" : "current-password"} />{register && <span className="mt-1 block text-xs text-slate-400">Use at least 10 characters.</span>}</label>
    {!register && <div className="mt-2 text-right"><Link to="/forgot-password" className="text-sm font-bold text-accent">Forgot password?</Link></div>}
    <button className="button mt-6 w-full justify-center">{register ? "Create account" : "Sign in"} <ArrowRight size={16} /></button>
    <p className="mt-5 text-center text-sm text-slate-500">{register ? "Already registered?" : "New to JobConnect?"} <Link className="font-bold text-accent" to={register ? "/login" : "/register"}>{register ? "Sign in" : "Create account"}</Link></p>
  </form></main>;
}

function ForgotPassword({ fail, notify }) {
  async function submit(event) {
    event.preventDefault();
    try { const { data } = await api.post("/auth/forgot-password", { email: new FormData(event.currentTarget).get("email") }); notify(data.message); }
    catch (error) { fail(getErrorMessage(error)); }
  }
  return <main className="page-wrap flex min-h-[65vh] items-center justify-center py-12"><form onSubmit={submit} className="w-full max-w-md rounded-2xl border p-8"><h1 className="text-2xl font-extrabold text-navy">Reset your password</h1><p className="mt-2 text-sm text-slate-500">We'll send a reset link if the account is registered.</p><label className="form-label">Email address<input className="field" name="email" type="email" required /></label><button className="button mt-5 w-full justify-center">Send reset link</button></form></main>;
}

function TokenAction({ action, title, fail, notify }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token");
  useEffect(() => {
    if (action !== "verify-email") return;
    if (!token) { fail("Verification token is missing."); return; }
    api.post("/auth/verify-email", { token }).then(({ data }) => { notify(data.message); navigate("/login"); }).catch((error) => fail(getErrorMessage(error)));
  }, []);
  async function reset(event) {
    event.preventDefault();
    try { const { data } = await api.post("/auth/reset-password", { token, password: new FormData(event.currentTarget).get("password") }); notify(data.message); navigate("/login"); }
    catch (error) { fail(getErrorMessage(error)); }
  }
  if (action === "verify-email") return <main className="page-wrap min-h-[55vh] py-20 text-center"><h1 className="text-2xl font-bold">{title}</h1><p className="mt-3 text-slate-500">Confirming your email address...</p></main>;
  return <main className="page-wrap flex min-h-[65vh] items-center justify-center py-12"><form onSubmit={reset} className="w-full max-w-md rounded-2xl border p-8"><h1 className="text-2xl font-extrabold text-navy">{title}</h1><label className="form-label">New password<input className="field" name="password" type="password" minLength={10} required /></label><button className="button mt-5 w-full justify-center">Update password</button></form></main>;
}

function Dashboard({ user, fail, notify }) {
  const [applications, setApplications] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [pendingJobs, setPendingJobs] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [organization, setOrganization] = useState(null);
  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("overview");
  const [categoriesList, setCategoriesList] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    const requests = user.role === "seeker" ? [api.get("/applications/mine")] :
      user.role === "employer" ? [api.get("/applications/employer"), api.get("/organizations/me")] :
        [api.get("/admin/stats"), api.get("/admin/jobs"), api.get("/admin/organizations")];
    Promise.all([...requests, api.get("/notifications")]).then((results) => {
      if (user.role === "seeker") setApplications(results[0].data.applications);
      if (user.role === "employer") { setIncoming(results[0].data.applications); setOrganization(results[1].data.organization); }
      if (user.role === "admin") {
        setStats(results[0].data.stats); setPendingJobs(results[1].data.jobs); setOrganizations(results[2].data.organizations);
      }
      setNotifications(results[results.length - 1].data.notifications);
    }).catch((error) => fail(getErrorMessage(error))).finally(() => setLoading(false));
  }, [user]);

  if (!user) return null;
  const tabs = user.role === "admin" ? ["overview", "jobs", "organizations", "notifications"] :
    user.role === "employer" ? ["overview", "organization profile", "post a job", "applicants", "notifications"] :
      ["overview", "applications", "notifications"];

  async function updateStatus(applicationId, status) {
    try { await api.patch(`/applications/${applicationId}/status`, { status }); setIncoming((all) => all.map((item) => item.id === applicationId ? { ...item, status } : item)); notify("Application status updated."); }
    catch (error) { fail(getErrorMessage(error)); }
  }
  async function moderate(kind, id, status) {
    try {
      if (kind === "jobs") { await api.patch(`/admin/jobs/${id}`, { status }); setPendingJobs((all) => all.filter((item) => item.id !== id)); }
      else { await api.patch(`/admin/organizations/${id}`, { status }); setOrganizations((all) => all.map((item) => item.id === id ? { ...item, status } : item)); }
      notify(`${kind === "jobs" ? "Job" : "Organization"} ${status}.`);
    } catch (error) { fail(getErrorMessage(error)); }
  }
  async function markRead(id) {
    try { await api.patch(`/notifications/${id}/read`); setNotifications((all) => all.map((item) => item.id === id ? { ...item, is_read: true } : item)); }
    catch (error) { fail(getErrorMessage(error)); }
  }

  return <main className="page-wrap min-h-[70vh] py-10">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow capitalize">{user.role} workspace</p><h1 className="text-3xl font-black text-navy">Hello, {user.full_name.split(" ")[0]}</h1></div>{user.role === "employer" && <button className="button" onClick={() => setTab("post a job")}>Post a job <ArrowRight size={16}/></button>}</div>
    <div className="mt-8 grid gap-8 lg:grid-cols-[220px_1fr]">
      <aside className="flex gap-2 overflow-auto lg:flex-col">{tabs.map((item) => <button onClick={() => setTab(item)} key={item} className={`whitespace-nowrap rounded-lg px-4 py-3 text-left text-sm font-bold capitalize ${tab === item ? "bg-navy text-white" : "bg-mist text-slate-600"}`}>{item}</button>)}</aside>
      <section className="min-w-0">
        {loading ? <p className="py-8 text-slate-500">Loading your workspace...</p> :
          tab === "overview" ? <Overview user={user} applications={applications} incoming={incoming} stats={stats} organizations={organizations} organization={organization} /> :
          tab === "organization profile" ? <OrganizationSettings organization={organization} setOrganization={setOrganization} fail={fail} notify={notify} /> :
          tab === "post a job" ? <JobForm categories={categoriesList} fail={fail} notify={notify} /> :
          tab === "applications" ? <ApplicationList items={applications} /> :
          tab === "applicants" ? <ApplicantList items={incoming} onStatus={updateStatus} /> :
          tab === "jobs" ? <ModerationList type="jobs" items={pendingJobs} onModerate={moderate} /> :
          tab === "organizations" ? <ModerationList type="organizations" items={organizations.filter((item) => item.status === "pending")} onModerate={moderate} /> :
          <NotificationList items={notifications} onRead={markRead} />}
      </section>
    </div>
  </main>;
}

function Overview({ user, applications, incoming, stats, organizations, organization }) {
  const cards = user.role === "admin" ? [["Users", stats?.users], ["Organizations", stats?.organizations], ["Pending jobs", stats?.pending_jobs], ["Applications", stats?.applications]] :
    user.role === "employer" ? [["Applications received", incoming.length], ["Organization", "Verification required"], ["Active jobs", "Manage roles"], ["Hiring", "Review candidates"]] :
      [["Applications", applications.length], ["Profile", "Build your profile"], ["Saved jobs", "Explore roles"], ["Career", "Keep growing"]];
  return <><h2 className="text-xl font-extrabold text-navy">Overview</h2><div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value]) => <div key={label} className="rounded-xl border border-slate-100 p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-black capitalize text-navy">{value ?? "—"}</p></div>)}</div>
    {user.role === "employer" && organization && <div className="mt-6 rounded-xl bg-orange-50 p-5"><p className="font-bold text-navy">Organization verification: <span className="capitalize">{organization.status}</span></p><p className="mt-1 text-sm text-slate-600">Upload verification documents in Organization Profile. Public job listings are available after administrator verification.</p></div>}
  </>;
}

function OrganizationSettings({ organization, setOrganization, fail, notify }) {
  const [uploading, setUploading] = useState(false);
  async function save(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const { data } = await api.put("/organizations/me", values);
      setOrganization((current) => ({ ...current, ...data.organization }));
      notify("Organization profile saved.");
    } catch (error) { fail(getErrorMessage(error)); }
  }
  async function uploadDocument(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    setUploading(true);
    try {
      await api.post("/uploads", formData);
      const { data } = await api.get("/organizations/me");
      setOrganization(data.organization);
      notify("Verification document uploaded.");
    } catch (error) { fail(getErrorMessage(error)); }
    finally { setUploading(false); event.target.value = ""; }
  }
  return <div className="rounded-xl border border-slate-100 p-6">
    <h2 className="text-xl font-extrabold text-navy">Organization profile & verification</h2>
    <p className="mt-1 text-sm text-slate-500">Keep your organization details current and submit a registration document for review.</p>
    <form onSubmit={save} className="mt-4 grid gap-1 sm:grid-cols-2">
      {[
        ["name", "Organization name"], ["email", "Contact email"], ["phone", "Phone"],
        ["website", "Website"], ["country", "Country"], ["city", "City"]
      ].map(([name, label]) => <label key={name} className="form-label">{label}<input className="field" name={name} defaultValue={organization?.[name] || ""} required={name === "name"} /></label>)}
      <label className="form-label sm:col-span-2">Description<textarea className="field min-h-24" name="description" defaultValue={organization?.description || ""} /></label>
      <div className="mt-4 sm:col-span-2"><button className="button">Save profile</button></div>
    </form>
    <div className="mt-8 border-t border-slate-100 pt-6">
      <h3 className="font-extrabold text-navy">Verification documents</h3>
      <label className="form-label max-w-lg">Upload a PDF or image<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={uploadDocument} className="field file:mr-2 file:border-0 file:bg-white file:px-2 file:py-1 file:font-bold" /></label>
      {uploading && <p className="mt-2 text-sm text-slate-500">Uploading document...</p>}
      {organization?.documents?.length > 0 && <ul className="mt-4 space-y-2">{organization.documents.map((document) => <li key={document.id}><a className="text-sm font-bold text-accent" href={document.url} target="_blank" rel="noreferrer">View submitted document ({document.type})</a></li>)}</ul>}
      {organization?.documents?.length === 0 && <p className="mt-3 text-sm text-slate-500">No documents uploaded yet.</p>}
    </div>
  </div>;
}

function ApplicationList({ items }) {
  if (!items.length) return <EmptyState title="No applications yet" text="When you apply for a role, you'll be able to track it here." />;
  return <div className="space-y-3">{items.map((item) => <div key={item.id} className="rounded-xl border border-slate-100 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-extrabold text-navy">{item.title}</h3><p className="mt-1 text-sm text-slate-500">{item.organization} · {item.location}, {item.country}</p></div><span className="pill capitalize">{item.status.replaceAll("_", " ")}</span></div><p className="mt-3 text-xs text-slate-400">Applied {new Date(item.created_at).toLocaleDateString()}</p></div>)}</div>;
}

function ApplicantList({ items, onStatus }) {
  if (!items.length) return <EmptyState title="No applicants yet" text="Applications for your posted jobs will appear here." />;
  return <div className="space-y-3">{items.map((item) => <div key={item.id} className="rounded-xl border border-slate-100 p-5"><div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-extrabold text-navy">{item.applicant_name}</h3><p className="text-sm text-slate-500">{item.applicant_email} · {item.title}</p></div><select aria-label={`Update status for ${item.applicant_name}`} className="field w-auto py-2" value={item.status} onChange={(event) => onStatus(item.id, event.target.value)}>{["submitted","under_review","shortlisted","interview_scheduled","accepted","rejected"].map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select></div>{item.cv_url && <a className="mt-3 inline-block text-sm font-bold text-accent" href={item.cv_url} target="_blank" rel="noreferrer">View CV</a>}{item.cover_letter && <p className="mt-3 whitespace-pre-line text-sm text-slate-600">{item.cover_letter}</p>}</div>)}</div>;
}

function ModerationList({ type, items, onModerate }) {
  if (!items.length) return <EmptyState title={type === "jobs" ? "No jobs awaiting review" : "No organizations awaiting review"} text="Pending submissions will appear here." />;
  return <div className="space-y-3">{items.map((item) => <div key={item.id} className="rounded-xl border border-slate-100 p-5"><div className="flex flex-wrap items-center justify-between gap-4"><div><h3 className="font-extrabold text-navy">{item.title || item.name}</h3><p className="mt-1 text-sm text-slate-500">{item.organization || item.owner_email} · <span className="capitalize">{item.status}</span></p></div><div className="flex gap-2"><button onClick={() => onModerate(type, item.id, "rejected")} className="button button-outline !px-3 !py-2">Reject</button><button onClick={() => onModerate(type, item.id, type === "jobs" ? "published" : "verified")} className="button !px-3 !py-2">{type === "jobs" ? "Approve" : "Verify"}</button></div></div>{type === "organizations" && item.documents?.length > 0 && <div className="mt-3 flex flex-wrap gap-3">{item.documents.map((document) => <a key={document.id} className="text-sm font-bold text-accent" href={document.url} target="_blank" rel="noreferrer">Review submitted document</a>)}</div>}</div>)}</div>;
}

function NotificationList({ items, onRead }) {
  if (!items.length) return <EmptyState title="You're all caught up" text="New updates will show here." />;
  return <div className="space-y-3">{items.map((item) => <div key={item.id} className={`rounded-xl border p-5 ${item.is_read ? "border-slate-100" : "border-orange-200 bg-orange-50/50"}`}><div className="flex justify-between gap-4"><div><h3 className="font-bold text-navy">{item.title}</h3><p className="mt-1 text-sm text-slate-600">{item.message}</p><p className="mt-2 text-xs text-slate-400">{new Date(item.created_at).toLocaleString()}</p></div>{!item.is_read && <button className="text-xs font-bold text-accent" onClick={() => onRead(item.id)}>Mark read</button>}</div></div>)}</div>;
}

function JobForm({ fail, notify }) {
  async function submit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = Object.fromEntries(new FormData(formElement));
    const body = { ...form, vacancies: Number(form.vacancies || 1), deadline: form.deadline, skills: form.skills ? form.skills.split(",").map((skill) => skill.trim()).filter(Boolean) : [] };
    try { const { data } = await api.post("/jobs", body); notify(data.message); formElement.reset(); }
    catch (error) { fail(getErrorMessage(error)); }
  }
  return <form onSubmit={submit} className="rounded-xl border border-slate-100 p-6"><h2 className="text-xl font-extrabold text-navy">Submit a job for review</h2><p className="mt-1 text-sm text-slate-500">Your vacancy will become public after approval and organization verification.</p><div className="mt-5 grid gap-4 sm:grid-cols-2">
    <FormField name="title" label="Job title" required /><FormField name="country" label="Country" required /><FormField name="location" label="City or location" required />
    <label className="form-label">Employment type<select name="employmentType" className="field">{["full-time","part-time","contract","internship","temporary","volunteer","freelance"].map((type) => <option key={type} value={type}>{type.replace("-", " ")}</option>)}</select></label>
    <label className="form-label">Workplace<select name="workplace" className="field"><option value="on-site">On-site</option><option value="remote">Remote</option><option value="hybrid">Hybrid</option></select></label><FormField name="deadline" label="Application deadline" type="date" required />
    <FormField name="vacancies" label="Number of vacancies" type="number" defaultValue="1" required /><FormField name="skills" label="Required skills (comma separated)" />
    <label className="form-label sm:col-span-2">Job description<textarea className="field min-h-32" name="description" minLength={30} required /></label>
    <label className="form-label sm:col-span-2">Responsibilities<textarea className="field min-h-24" name="responsibilities" /></label>
    <label className="form-label sm:col-span-2">Qualifications<textarea className="field min-h-24" name="qualifications" /></label>
  </div><button className="button mt-5">Submit for approval <ArrowRight size={16}/></button></form>;
}

function FormField({ name, label, type = "text", required = false, defaultValue }) {
  return <label className="form-label">{label}<input className="field" name={name} type={type} required={required} defaultValue={defaultValue} /></label>;
}

function EmptyState({ title, text }) {
  return <div className="rounded-xl border border-dashed border-slate-200 px-5 py-14 text-center"><CheckCircle2 className="mx-auto text-slate-300" size={32}/><h2 className="mt-3 font-bold text-navy">{title}</h2><p className="mt-1 text-sm text-slate-500">{text}</p></div>;
}

function Footer() {
  return <footer className="bg-navy py-10 text-white"><div className="page-wrap flex flex-col justify-between gap-8 sm:flex-row"><div><Link to="/" className="text-lg font-extrabold">JobConnect<span className="text-orange-300">Africa</span></Link><p className="mt-2 max-w-sm text-sm leading-6 text-blue-100">Connecting talent and opportunity across Africa.</p></div><div className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-blue-100"><Link to="/jobs">Browse jobs</Link><Link to="/register">For employers</Link><a href="mailto:hello@jobconnect.africa">Contact</a><span>Privacy · Terms</span></div></div><div className="page-wrap mt-8 border-t border-white/15 pt-5 text-xs text-blue-200">© {new Date().getFullYear()} JobConnect Africa. Built for opportunity.</div></footer>;
}

export default App;
