"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Archive, Folder, Loader2, MessageSquare, Pencil, Plus, Search } from "lucide-react";
import { Header } from "@/components/layout/header";
import { TopbarActions } from "./topbar";
import { ListPager } from "./pager";
import { fitModeActive, useFitLimit } from "@/lib/use-fit-limit";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { apiError } from "@/lib/owner-overview";
import { assistantDate, ownerAssistantApi, type ChatFolder } from "@/lib/owner-assistant";

export function AssistantProjectsPage() { return <Suspense fallback={<div className="na-loading">Loading…</div>}><ProjectsRoute /></Suspense>; }
function ProjectsRoute() { const params = useSearchParams(); return <Projects key={params.get("folder") || "all"} folderId={params.get("folder") || undefined} history={params.get("history") === "all"} />; }
function Projects({ folderId, history }: { folderId?: string; history: boolean }) {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("updated");
  const [page, setPage] = useState(1);
  const [chatSearch, setChatSearch] = useState("");
  const [archived, setArchived] = useState(false);
  const [archivedFoldersOpen, setArchivedFoldersOpen] = useState(false);
  const [edit, setEdit] = useState<ChatFolder | "new" | null>(null);
  const [name, setName] = useState(""), [description, setDescription] = useState("");
  const folders = useQuery({ queryKey: ["assistant", "folders"], queryFn: ownerAssistantApi.folders });
  const archivedFolders = useQuery({ queryKey: ["assistant", "folders", "archived"], queryFn: ownerAssistantApi.archivedFolders, enabled: archivedFoldersOpen });
  // Fit mode: folders show one row at a time (as many as the grid has columns); the conversation list gets the rest of the screen.
  const folderGrid = useRef<HTMLDivElement>(null), chatList = useRef<HTMLDivElement>(null);
  const folderColumns = useGridColumns(folderGrid), [folderPage, setFolderPage] = useState(1);
  const chatLimit = useFitLimit(chatList, { fallback: 20, min: 3, max: 60, itemSelector: ".na-conversation-list > div", page, setPage, cacheKey: "owner-assistant-chats" });
  const chats = useQuery({ queryKey: ["assistant", "conversations", "projects", folderId, archived, page, chatSearch, chatLimit], queryFn: () => ownerAssistantApi.conversations({ folder: folderId, archived, page, limit: chatLimit, q: chatSearch }) });
  const save = useMutation({ mutationFn: () => edit === "new" ? ownerAssistantApi.createFolder({ name, description }) : ownerAssistantApi.updateFolder((edit as ChatFolder)._id, { name, description }), onSuccess: () => { setEdit(null); queryClient.invalidateQueries({ queryKey: ["assistant", "folders"] }); } });
  const archiveFolder = useMutation({ mutationFn: (id: string) => ownerAssistantApi.updateFolder(id, { archive: true }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["assistant", "folders"] }) });
  const restoreFolder = useMutation({ mutationFn: (id: string) => ownerAssistantApi.updateFolder(id, { archive: false }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["assistant", "folders"] }) });
  const updateChat = useMutation({ mutationFn: (id: string) => ownerAssistantApi.updateConversation(id, { status: archived ? "active" : "archived" }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["assistant", "conversations"] }); queryClient.invalidateQueries({ queryKey: ["assistant", "folders"] }); } });
  const selectedFolder = folders.data?.find(folder => folder._id === folderId);
  const filteredFolders = (folders.data || []).filter(folder => `${folder.name} ${folder.description}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : b.updatedAt.localeCompare(a.updatedAt));
  const visibleChats = chats.data?.data || [];
  const folderLimit = folderColumns || filteredFolders.length || 1, folderPages = Math.max(1, Math.ceil(filteredFolders.length / folderLimit)), folderCurrent = Math.min(folderPage, folderPages);
  const openFolderForm = (folder: ChatFolder | "new") => { save.reset(); setEdit(folder); setName(folder === "new" ? "" : folder.name); setDescription(folder === "new" ? "" : folder.description); };
  return <div className="na-page fit-page"><Header title={folderId ? selectedFolder?.name || "Chat folder" : history ? "Chat history" : "Projects"} back={folderId || history ? { href: "/assistant/projects", label: "Projects" } : undefined} /><div className="na-projects-content"><TopbarActions><button className="nv-button na-primary" onClick={() => openFolderForm("new")}><Plus size={15} /> New folder</button></TopbarActions>
    {folders.isError && <div className="nv-inline-error" role="alert">{apiError(folders.error)}<button onClick={() => folders.refetch()}>Retry</button></div>}
    {!folderId && !history && <><div className="na-project-filters"><label className="na-search"><Search size={14} /><input aria-label="Search folders" value={query} onChange={e => { setQuery(e.target.value); setFolderPage(1); }} placeholder="Search folders…" /></label><select className="na-select" aria-label="Sort folders" value={sort} onChange={e => setSort(e.target.value)}><option value="updated">Last updated</option><option value="name">Name</option></select></div><div className="na-history-heading"><div className="na-section-subtitle"><h2>Chat folders</h2><p>Organized Assistant conversations</p></div><button className="nv-button" onClick={() => setArchivedFoldersOpen(true)}>Archived folders</button></div><div ref={folderGrid} className="na-folder-grid">{folders.isLoading ? <div className="na-loading"><Loader2 className="animate-spin" size={18} /> Loading folders…</div> : filteredFolders.slice((folderCurrent - 1) * folderLimit, folderCurrent * folderLimit).map(folder => <article className="na-folder-card" key={folder._id}><div><span className="na-square-icon"><Folder size={16} /></span><span><h3>{folder.name}</h3><small>{folder.chatCount} chats</small></span></div><p>{folder.description || "A place to keep related conversations together."}</p><footer><span>Updated {assistantDate(folder.updatedAt)}</span><Link href={`/assistant/projects?folder=${folder._id}`}>Open folder <ArrowRight size={12} /></Link></footer><div className="na-folder-actions"><button aria-label={`Rename ${folder.name}`} onClick={() => openFolderForm(folder)}><Pencil size={12} /></button><button aria-label={`Archive folder ${folder.name}; chats remain in history`} disabled={archiveFolder.isPending} onClick={() => archiveFolder.mutate(folder._id)}><Archive size={12} /></button></div></article>)}{!folders.isLoading && !folders.isError && filteredFolders.length === 0 && <div className="na-empty"><Folder size={26} /><h3>{query ? "No matching folders" : "Make a little space for your ideas."}</h3><p>Create a folder to keep related Assistant chats together.</p><button className="nv-button" onClick={() => openFolderForm("new")}><Plus size={12} /> Create folder</button></div>}</div><ListPager page={folderCurrent} pages={folderPages} total={filteredFolders.length} noun="folders" onPage={setFolderPage} /></>}
    <div className="na-history-heading"><div className="na-section-subtitle"><h2>{folderId ? "Conversations" : "Your conversations"}</h2><p>{archived ? "Restore an archived conversation to continue." : "Continue a chat or organize it into a folder."}</p></div><Link className="nv-button" href={folderId ? `/assistant?folder=${folderId}` : "/assistant"}><Plus size={13} /> New chat</Link></div><div className="na-history-filters"><label className="na-search"><Search size={13} /><input placeholder="Search conversations…" aria-label="Search conversations" value={chatSearch} onChange={e => { setChatSearch(e.target.value); setPage(1); }} maxLength={80} /></label><label className="na-check"><input type="checkbox" checked={archived} onChange={e => { setArchived(e.target.checked); setPage(1); }} /> Archived</label></div>
    {chats.isLoading && <div className="na-loading"><Loader2 className="animate-spin" size={18} /> Loading conversations…</div>}{chats.isError && <div className="nv-inline-error" role="alert">{apiError(chats.error)}<button onClick={() => chats.refetch()}>Retry</button></div>}<div ref={chatList} className="na-conversation-list fit-list-box">{visibleChats.map(chat => <div key={chat._id}><Link href={`/assistant?chat=${chat._id}`}><MessageSquare size={16} /><span><strong>{chat.pinned ? "★ " : ""}{chat.title}</strong><small>Updated {assistantDate(chat.lastMessageAt)}</small></span><ArrowRight size={14} /></Link><button className="nv-button" disabled={updateChat.isPending} onClick={() => updateChat.mutate(chat._id)}>{archived ? "Restore" : "Archive"}</button></div>)}</div>{!chats.isLoading && !chats.isError && visibleChats.length === 0 && <div className="na-empty"><MessageSquare size={23} /><h3>No conversations here yet.</h3><p>{chatSearch ? "Try a different title or another page." : "Start a chat with Kora to get things moving."}</p></div>}
    {chats.data && chats.data.meta.pages > 1 && <div className="na-pagination"><button className="nv-button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {chats.data.meta.pages}</span><button className="nv-button" disabled={page >= chats.data.meta.pages} onClick={() => setPage(page + 1)}>Next</button></div>}{(archiveFolder.isError || updateChat.isError) && <p className="nv-inline-error" role="alert">{apiError(archiveFolder.error || updateChat.error)}</p>}
  </div><Dialog open={archivedFoldersOpen} onOpenChange={setArchivedFoldersOpen}><DialogContent className="na-dialog"><DialogTitle>Archived folders</DialogTitle><DialogDescription>Restore a folder to organize its conversations again.</DialogDescription><div className="na-gap-list">{archivedFolders.data?.map(folder => <button key={folder._id} disabled={restoreFolder.isPending} onClick={() => restoreFolder.mutate(folder._id)}><span><strong>{folder.name}</strong><small>{folder.chatCount} chats</small></span><span>Restore</span></button>)}{archivedFolders.isLoading && <p className="na-muted-note">Loading folders?</p>}{archivedFolders.data?.length === 0 && <p className="na-muted-note">No archived folders.</p>}{(restoreFolder.isError || archivedFolders.isError) && <p className="nv-inline-error" role="alert">{apiError(restoreFolder.error || archivedFolders.error)}</p>}</div></DialogContent></Dialog><Dialog open={Boolean(edit)} onOpenChange={open => { if (!open && !save.isPending) setEdit(null); }}><DialogContent className="na-dialog"><DialogTitle>{edit === "new" ? "Create a folder" : "Edit folder"}</DialogTitle><DialogDescription>Keep related chats in one place.</DialogDescription><form className="na-form" onSubmit={e => { e.preventDefault(); if (name.trim()) save.mutate(); }}><label>Folder name<input value={name} onChange={e => setName(e.target.value)} maxLength={80} required autoFocus /></label><label>Description<textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} maxLength={300} /></label>{save.isError && <p className="nv-inline-error" role="alert">{apiError(save.error)}</p>}<div className="na-form-actions"><button className="nv-button" type="button" onClick={() => setEdit(null)} disabled={save.isPending}>Cancel</button><button className="nv-button na-primary" type="submit" disabled={save.isPending || !name.trim()}>{save.isPending ? <Loader2 className="animate-spin" size={13} /> : <Folder size={13} />} Save folder</button></div></form></DialogContent></Dialog></div>;
}

/** Number of columns a CSS grid currently lays out (0 outside fit mode, so every item shows). */
function useGridColumns(ref: React.RefObject<HTMLDivElement | null>) {
  const [columns, setColumns] = useState(0);
  useEffect(() => {
    const measure = () => { const grid = ref.current; setColumns(grid && fitModeActive() ? getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length : 0); };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (ref.current && observer) observer.observe(ref.current);
    window.addEventListener("resize", measure);
    return () => { observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, [ref]);
  return columns;
}
