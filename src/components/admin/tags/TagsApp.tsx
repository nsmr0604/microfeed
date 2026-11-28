import {PlusIcon, TagsIcon} from "lucide-react";
import {useEffect, useRef, useState, type FormEvent} from "react";

import {tagAdminUrl, tagRequest, type TagList} from "@/client/tags";
import {AdminCollectionError, AdminCollectionLoading} from "@/components/admin/shared/AdminCollectionState";
import AdminDialog from "@/components/admin/shared/AdminDialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Textarea} from "@/components/ui/textarea";
import {normalizeTagName, TAG_NAME_MAX_LENGTH, tagNameError, type TagRecord} from "@/shared/Tags";

export default function TagsApp() {
  const [list, setList] = useState<TagList>({items: []});
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<TagRecord>();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [editorError, setEditorError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<TagRecord>();
  const editorTrigger = useRef<HTMLElement | null>(null);
  const nameError = name ? tagNameError(name) : undefined;

  async function load(cursor?: string) {
    setLoading(true);
    setListError("");
    try {
      const page = await tagRequest<TagList>(
        `${tagAdminUrl()}?limit=50${cursor ? `&next_cursor=${encodeURIComponent(cursor)}` : ""}`,
      );
      setList(current => ({...page, items: cursor ? [...current.items, ...page.items] : page.items}));
    } catch (cause) {
      setListError(cause instanceof Error ? cause.message : "タグを読み込めませんでした。");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  function openEditor(trigger: HTMLElement, tag?: TagRecord) {
    editorTrigger.current = trigger;
    setEditing(tag);
    setName(tag?.name ?? "");
    setSlug(tag?.slug ?? "");
    setDescription(tag?.description ?? "");
    setEditorError("");
    setEditorOpen(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const invalid = tagNameError(name);
    if (invalid) {
      setEditorError(invalid);
      return;
    }
    setBusy(true);
    setEditorError("");
    try {
      await tagRequest(tagAdminUrl(editing ? `by-id/${editing.id}` : ""), {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify({name, description, ...(slug.trim() ? {slug} : {})}),
      });
      await load();
      setEditorOpen(false);
    } catch (cause) {
      setEditorError(cause instanceof Error ? cause.message : "タグを保存できませんでした。");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleting || busy) return;
    setBusy(true);
    setListError("");
    try {
      await tagRequest(tagAdminUrl(`by-id/${deleting.id}`), {method: "DELETE"});
      setDeleting(undefined);
      await load();
    } catch (cause) {
      setDeleting(undefined);
      setListError(cause instanceof Error ? cause.message : "タグを削除できませんでした。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-3xl text-sm text-muted-foreground">
          タグは空のタグも含め常に公開されます。公開済みのアイテムのみが
          タグ ページとフィードに表示されます。
        </p>
        <Button disabled={busy} onClick={event => openEditor(event.currentTarget)}>
          <PlusIcon aria-hidden="true" /> タグを追加
        </Button>
      </div>

      {listError && <AdminCollectionError message={listError} retry={() => void load()} />}

      {loading && !list.items.length ? (
        <AdminCollectionLoading label="タグを読み込み中" />
      ) : list.items.length > 0 ? (
        <div aria-busy={loading} className="overflow-hidden rounded-[14px] border bg-card shadow-xs">
          <div className="overflow-x-auto">
            <table aria-label="タグ" className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">タグ</th>
                  <th scope="col" className="px-5 py-3 font-medium">URL パス</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">公開済みアイテム</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {list.items.map(tag => (
                  <tr key={tag.id}>
                    <th scope="row" className="max-w-sm px-5 py-4 font-normal">
                      <span className="font-medium break-words [overflow-wrap:anywhere]">{tag.name}</span>
                      {tag.description && <p className="mt-1 line-clamp-2 break-words text-muted-foreground [overflow-wrap:anywhere]">{tag.description}</p>}
                    </th>
                    <td className="max-w-xs px-5 py-4">
                      <a className="break-all text-muted-foreground underline-offset-4 hover:underline" href={tag.url}>/tags/{tag.slug}/</a>
                    </td>
                    <td className="px-5 py-4 text-right tabular-nums">{tag.published_item_count}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Button aria-label={`${tag.name} を編集`} disabled={busy} onClick={event => openEditor(event.currentTarget, tag)} size="sm" variant="outline">編集</Button>
                        <Button aria-label={`${tag.name} を削除`} disabled={busy} onClick={() => setDeleting(tag)} size="sm" variant="outline">削除</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : !listError && (
        <section className="rounded-[14px] border bg-card p-8 text-center shadow-xs">
          <TagsIcon aria-hidden="true" className="mx-auto mb-3 size-8 text-muted-foreground" />
          <h2 className="font-semibold">タグはまだありません</h2>
          <p className="mt-1 text-sm text-muted-foreground">公開済みアイテムを整理するためにタグを追加しましょう。</p>
        </section>
      )}

      {list.next_cursor && <div><Button disabled={busy || loading} variant="outline" onClick={() => void load(list.next_cursor)}>{loading ? "読み込み中…" : "さらに表示"}</Button></div>}

      <AdminDialog closeDisabled={busy} finalFocus={editorTrigger} onOpenChange={setEditorOpen} open={editorOpen} title={editing ? "タグを編集" : "タグを追加"}>
        <form className="grid gap-4" onSubmit={save}>
          <div className="grid gap-2">
            <Label htmlFor="tag-name">名前</Label>
            <Input
              aria-describedby={`tag-name-hint${nameError ? " tag-name-error" : ""}`}
              aria-invalid={Boolean(nameError)} disabled={busy} id="tag-name"
              onChange={event => setName(event.target.value)} required value={name}
            />
            <p className="text-sm text-muted-foreground" id="tag-name-hint">{Array.from(normalizeTagName(name)).length}/{TAG_NAME_MAX_LENGTH} 文字</p>
            {nameError && <p className="text-sm text-destructive" id="tag-name-error" role="alert">{nameError}</p>}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="tag-slug">URL スラッグ</Label>
            <Input aria-describedby="tag-slug-hint" disabled={busy} id="tag-slug" onChange={event => setSlug(event.target.value)} placeholder="名前から自動生成" value={slug} />
            <p className="text-sm text-muted-foreground" id="tag-slug-hint">名前を編集しても既存のスラッグは保持されます。スラッグを変更すると古い公開 URL はリダイレクトされます。</p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="tag-description">説明</Label>
            <Textarea disabled={busy} id="tag-description" onChange={event => setDescription(event.target.value)} value={description} />
          </div>
          {editorError && <p className="text-sm text-destructive" role="alert">{editorError}</p>}
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button disabled={busy} onClick={() => setEditorOpen(false)} type="button" variant="outline">キャンセル</Button>
            <Button disabled={busy || Boolean(nameError)} type="submit">{busy ? "保存中…" : editing ? "タグを保存" : "タグを作成"}</Button>
          </div>
        </form>
      </AdminDialog>

      <AlertDialog open={Boolean(deleting)} onOpenChange={(open, details) => {
        if (!open && busy) details.cancel();
        else if (!open) setDeleting(undefined);
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{deleting?.name} を削除しますか？</AlertDialogTitle>
            <AlertDialogDescription>このタグはすべてのアイテムから削除されます。アイテム自体は保持されますが、タグの公開ページとフィードは Not Found を返します。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>キャンセル</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={() => void remove()}>タグを削除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
