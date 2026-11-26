import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import api from "../../../api/axios";
import "./admin-console.css";

type Realm = { id: number; name: string };
type Overview = Record<"realms" | "users" | "clients" | "groups" | "roles", number>;
type Client = { client_id: string; name: string; is_active: boolean; allowed_grant_types: string[]; roles: { name: string }[] };
type User = { id: number; email: string; first_name?: string; last_name?: string; is_admin: boolean; is_active: boolean; groups: string[]; roles: string[] };
type Named = { name: string; roles?: string[] };
type Section = "overview" | "clients" | "users" | "groups" | "roles";

const grants = ["password", "refresh_token", "google", "client_credentials"];

function AdminConsole() {
  const [section, setSection] = useState<Section>("overview");
  const [realms, setRealms] = useState<Realm[]>([]);
  const [realm, setRealm] = useState("master");
  const [overview, setOverview] = useState<Overview>();
  const [clients, setClients] = useState<Client[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Named[]>([]);
  const [roles, setRoles] = useState<Named[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      const [realmData, overviewData, clientData, userData, groupData, roleData] = await Promise.all([
        api.get<Realm[]>("/admin/realms"), api.get<Overview>("/admin/overview"),
        api.get<Client[]>(`/admin/realms/${encodeURIComponent(realm)}/clients`),
        api.get<User[]>(`/admin/realms/${encodeURIComponent(realm)}/users`),
        api.get<Named[]>(`/admin/realms/${encodeURIComponent(realm)}/groups`),
        api.get<Named[]>(`/admin/realms/${encodeURIComponent(realm)}/roles`),
      ]);
      setRealms(realmData.data); setOverview(overviewData.data); setClients(clientData.data);
      setUsers(userData.data); setGroups(groupData.data); setRoles(roleData.data);
    } catch (requestError: any) {
      setError(requestError.response?.data?.detail ?? "Could not load the administration data.");
    }
  }, [realm]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { setNotice(""); }, [realm, section]);

  const notify = async (action: () => Promise<unknown>, message: string) => {
    try { await action(); setNotice(message); await load(); }
    catch (requestError: any) { setError(requestError.response?.data?.detail ?? "The change could not be saved."); }
  };

  const content = useMemo(() => {
    if (section === "overview") return <OverviewPanel overview={overview} />;
    if (section === "clients") return <ClientsPanel clients={clients} realm={realm} onChange={notify} />;
    if (section === "users") return <UsersPanel users={users} realm={realm} onChange={notify} />;
    if (section === "groups") return <NamedPanel title="Groups" items={groups} realm={realm} path="groups" onChange={notify} />;
    return <NamedPanel title="Realm roles" items={roles} realm={realm} path="roles" onChange={notify} />;
  }, [section, overview, clients, realm, users, groups, roles]);

  return <div className="admin-console">
    <aside className="admin-sidebar">
      <div className="brand"><span>◈</span><div>Auth Service<small>Administration</small></div></div>
      <label className="realm-picker">Realm<select value={realm} onChange={(event) => setRealm(event.target.value)}>{realms.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select></label>
      <form className="create-realm" onSubmit={(event) => { event.preventDefault(); const name = new FormData(event.currentTarget).get("name"); if (typeof name === "string" && name.trim()) void notify(() => api.post("/admin/realms", { name: name.trim() }), "Realm created."); event.currentTarget.reset(); }}><input name="name" aria-label="New realm name" placeholder="New realm"/><button type="submit">+</button></form>
      <nav>{([ ["overview", "Overview"], ["clients", "Clients"], ["users", "Users"], ["groups", "Groups"], ["roles", "Realm roles"] ] as [Section, string][]).map(([key, label]) => <button key={key} className={section === key ? "active" : ""} onClick={() => setSection(key)}>{label}</button>)}</nav>
      <p className="sidebar-note">Signed-in administrators can manage the selected realm.</p>
    </aside>
    <main className="admin-main">
      <header><div><p className="eyebrow">Realm / {realm}</p><h1>{section === "overview" ? "Administration overview" : section[0].toUpperCase() + section.slice(1)}</h1></div><button className="refresh" onClick={() => void load()}>Refresh</button></header>
      {error && <div className="message error">{error}<button onClick={() => setError("")}>×</button></div>}
      {notice && <div className="message success">{notice}<button onClick={() => setNotice("")}>×</button></div>}
      {content}
    </main>
  </div>;
}

function OverviewPanel({ overview }: { overview?: Overview }) { return <><div className="stat-grid">{Object.entries(overview ?? {}).map(([label, count]) => <article key={label} className="stat"><span>{label}</span><strong>{count}</strong></article>)}</div><article className="info-card"><h2>Authentication methods</h2><p>Clients currently support password, refresh-token, and Google token grants. Configure the grant types per client in the Clients section.</p></article></>; }

function ClientsPanel({ clients, realm, onChange }: { clients: Client[]; realm: string; onChange: (action: () => Promise<unknown>, message: string) => void }) {
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const form = new FormData(event.currentTarget); const selected = grants.filter((grant) => form.get(grant)); onChange(() => api.post(`/admin/realms/${realm}/clients`, { client_id: form.get("client_id"), client_secret: form.get("client_secret"), name: form.get("name"), allowed_grant_types: selected }), "Client created."); event.currentTarget.reset(); };
  return <><section className="panel"><h2>Create client</h2><form className="form-grid" onSubmit={submit}><input required name="client_id" placeholder="Client ID"/><input required name="name" placeholder="Display name"/><input required type="password" name="client_secret" placeholder="Client secret"/><fieldset>{grants.map((grant) => <label key={grant}><input defaultChecked={grant !== "google"} type="checkbox" name={grant}/>{grant.replace("_", " ")}</label>)}</fieldset><button className="primary" type="submit">Create client</button></form></section><section className="records">{clients.map((client) => <article className="record" key={client.client_id}><div><h3>{client.name}</h3><code>{client.client_id}</code><p>{client.allowed_grant_types.join(" · ")}</p></div><div className="record-actions"><span className={client.is_active ? "pill on" : "pill"}>{client.is_active ? "Active" : "Disabled"}</span><button onClick={() => onChange(() => api.patch(`/admin/realms/${realm}/clients/${client.client_id}`, { is_active: !client.is_active }), client.is_active ? "Client disabled." : "Client enabled.")}>{client.is_active ? "Disable" : "Enable"}</button></div></article>)}{!clients.length && <Empty label="No clients in this realm yet."/>}</section></>;
}

function UsersPanel({ users, realm, onChange }: { users: User[]; realm: string; onChange: (action: () => Promise<unknown>, message: string) => void }) {
  return <><section className="panel"><h2>Add user</h2><form className="form-grid" onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); onChange(() => api.post(`/admin/realms/${realm}/users`, { email: form.get("email"), password: form.get("password"), first_name: form.get("first_name"), last_name: form.get("last_name"), is_admin: Boolean(form.get("is_admin")) }), "User created."); event.currentTarget.reset(); }}><input required type="email" name="email" placeholder="Email address"/><input required type="password" name="password" placeholder="Temporary password"/><input name="first_name" placeholder="First name"/><input name="last_name" placeholder="Last name"/><label><input type="checkbox" name="is_admin"/> Administrator</label><button className="primary" type="submit">Create user</button></form></section><section className="records">{users.map((user) => <article className="record" key={user.id}><div><h3>{user.first_name || user.last_name ? `${user.first_name ?? ""} ${user.last_name ?? ""}` : user.email}</h3><p>{user.email} {user.is_admin && <span className="pill admin">Admin</span>}</p><small>{user.groups.length ? `Groups: ${user.groups.join(", ")}` : "No group memberships"}</small></div><div className="record-actions"><span className={user.is_active ? "pill on" : "pill"}>{user.is_active ? "Active" : "Disabled"}</span><button onClick={() => onChange(() => api.patch(`/admin/realms/${realm}/users/${user.id}`, { is_active: !user.is_active }), user.is_active ? "User disabled." : "User enabled.")}>{user.is_active ? "Disable" : "Enable"}</button></div></article>)}{!users.length && <Empty label="No users in this realm yet."/>}</section></>;
}

function NamedPanel({ title, items, realm, path, onChange }: { title: string; items: Named[]; realm: string; path: "groups" | "roles"; onChange: (action: () => Promise<unknown>, message: string) => void }) { return <><section className="panel"><h2>Create {title.slice(0, -1)}</h2><form className="inline-form" onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); const name = form.get("name"); if (typeof name === "string" && name.trim()) onChange(() => api.post(`/admin/realms/${realm}/${path}`, { name: name.trim() }), `${title.slice(0, -1)} created.`); event.currentTarget.reset(); }}><input required name="name" placeholder={`${title.slice(0, -1)} name`}/><button className="primary" type="submit">Create</button></form></section><section className="records">{items.map((item) => <article className="record" key={item.name}><div><h3>{item.name}</h3>{item.roles && <p>{item.roles.length ? `Roles: ${item.roles.join(", ")}` : "No roles assigned"}</p>}</div></article>)}{!items.length && <Empty label={`No ${title.toLowerCase()} in this realm yet.`}/>}</section></>; }
function Empty({ label }: { label: string }) { return <div className="empty">{label}</div>; }

export default AdminConsole;
