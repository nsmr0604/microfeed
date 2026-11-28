import {useEffect, useRef, useState} from "react";
import {ExternalLinkIcon, RefreshCwIcon, RotateCcwIcon, SaveIcon, Trash2Icon} from "lucide-react";

import {preventCloseWhenChanged} from "@/client/BrowserUtils";
import {showToast} from "@/client/ToastUtils";
import AdminCodeEditor from "@/components/admin/shared/AdminCodeEditor";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Textarea} from "@/components/ui/textarea";
import {ADMIN_URLS, PUBLIC_URLS} from "@/shared/StringUtils";
import {
  normalizeSiteFilenameInput,
  SITE_FILE_MAX_NAME_LENGTH,
  SITE_FILE_MEDIA_TYPES,
  type SiteFileMediaType,
  type SiteFileRecord,
} from "@/shared/SiteFiles";

interface Draft {
  content_type: SiteFileMediaType;
  draft_content: string;
  enabled: boolean;
  filename: string;
}

interface Preview {
  content_type: SiteFileMediaType;
  rendered_content: string;
  valid: true;
}

export function siteFileEditorLanguage(
  contentType: SiteFileMediaType,
): string | undefined {
  if (contentType === "text/plain") return undefined;
  if (contentType === "application/json" ||
      contentType === "application/manifest+json") return "json";
  if (contentType === "application/xml" ||
      contentType === "application/rss+xml") return "xml";
  if (contentType === "text/markdown") return "markdown";
  if (contentType === "text/yaml") return "yaml";
  if (contentType === "text/css") return "css";
  return "csv";
}

async function responseJson(response: Response): Promise<any> {
  const data = await response.json().catch(() => ({})) as Record<string, any>;
  if (!response.ok) throw new Error(data.error ?? "サイト ファイルの操作に失敗しました。");
  return data;
}

export default function SiteFileEditorApp({file}: {file?: SiteFileRecord}) {
  const [record, setRecord] = useState(file);
  const [draft, setDraft] = useState<Draft>({
    content_type: file?.content_type ?? "text/plain",
    draft_content: file?.draft_content ?? "",
    enabled: file?.enabled ?? false,
    filename: file?.filename ?? "",
  });
  const [changed, setChanged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<"source" | "preview">("source");
  const [preview, setPreview] = useState<Preview>();
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const changedRef = useRef(false);
  useEffect(() => preventCloseWhenChanged(() => changedRef.current), []);
  const markChanged = (value: boolean) => {
    changedRef.current = value;
    setChanged(value);
  };
  const update = (value: Partial<Draft>) => {
    setDraft((current) => ({...current, ...value}));
    markChanged(true);
    setPreview(undefined);
    setPreviewError("");
  };
  const applyRecord = (next: SiteFileRecord) => {
    setRecord(next);
    setDraft({
      content_type: next.content_type,
      draft_content: next.draft_content,
      enabled: next.enabled,
      filename: next.filename,
    });
    markChanged(false);
    setPreview(undefined);
    setPreviewError("");
  };
  const previewPayload = () => ({
    ...draft,
    ...(record ? {site_file_id: record.id} : {}),
  });
  const run = async (operation: () => Promise<SiteFileRecord>, success: string) => {
    setBusy(true);
    try {
      const next = await operation();
      applyRecord(next);
      showToast(success, "success");
      return next;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "サイト ファイルの操作に失敗しました。", "error");
      return undefined;
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    if (!draft.filename.trim()) {
      showToast("security.txt のようなルートのファイル名を入力してください。", "error");
      return;
    }
    const next = await run(async () => {
      if (draft.enabled) {
        await responseJson(await fetch(
          ADMIN_URLS.ajaxPreviewSiteFile(),
          {
            body: JSON.stringify(previewPayload()),
            headers: {"content-type": "application/json"},
            method: "POST",
          },
        ));
      }
      let saved = await responseJson(await fetch(
        record ? ADMIN_URLS.ajaxSiteFile(record.id) : ADMIN_URLS.ajaxSiteFiles(),
        {body: JSON.stringify(draft), headers: {"content-type": "application/json"}, method: record ? "PUT" : "POST"},
      )) as SiteFileRecord;
      if (draft.enabled) {
        saved = await responseJson(await fetch(
          ADMIN_URLS.ajaxPublishSiteFile(saved.id),
          {method: "POST"},
        )) as SiteFileRecord;
      }
      return saved;
    }, record ? "ファイルを保存しました。" : "ファイルを作成しました。");
    if (!record && next) window.location.assign(ADMIN_URLS.editSiteFile(next.id));
    return next;
  };
  const refreshPreview = async () => {
    setPreviewBusy(true);
    setPreviewError("");
    try {
      setPreview(await responseJson(await fetch(
        ADMIN_URLS.ajaxPreviewSiteFile(),
        {
          body: JSON.stringify(previewPayload()),
          headers: {"content-type": "application/json"},
          method: "POST",
        },
      )) as Preview);
    } catch (error) {
      setPreview(undefined);
      setPreviewError(
        error instanceof Error ? error.message : "プレビューをレンダリングできませんでした。",
      );
    } finally {
      setPreviewBusy(false);
    }
  };
  const selectPreview = () => {
    setActiveTab("preview");
    void refreshPreview();
  };
  const reset = async () => {
    if (
      !record ||
      !window.confirm(
        `既定の /${record.filename} に復元しますか？カスタム テンプレートと公開版は削除されます。`,
      )
    ) return;
    await run(async () => responseJson(await fetch(ADMIN_URLS.ajaxResetSiteFile(record.id), {method: "POST"})), "既定のファイルを復元しました。");
  };
  const remove = async () => {
    if (!record || !window.confirm(`/${record.filename} を削除しますか？`)) return;
    setBusy(true);
    try {
      await responseJson(await fetch(ADMIN_URLS.ajaxSiteFile(record.id), {method: "DELETE"}));
      markChanged(false);
      window.location.assign(ADMIN_URLS.siteFiles());
    } catch (error) {
      showToast(error instanceof Error ? error.message : "サイト ファイルを削除できませんでした。", "error");
      setBusy(false);
    }
  };
  return (
    <div className="grid gap-5">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="rounded-[14px] border bg-card p-5 shadow-xs">
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div aria-label="サイト ファイル エディターの表示" className="flex gap-1" role="tablist">
                <Button aria-selected={activeTab === "source"} onClick={() => setActiveTab("source")} role="tab" size="sm" type="button" variant={activeTab === "source" ? "default" : "outline"}>ソース</Button>
                <Button aria-selected={activeTab === "preview"} onClick={selectPreview} role="tab" size="sm" type="button" variant={activeTab === "preview" ? "default" : "outline"}>プレビュー</Button>
              </div>
              {activeTab === "preview" && (
                <Button disabled={previewBusy} onClick={() => void refreshPreview()} size="sm" type="button" variant="outline"><RefreshCwIcon aria-hidden="true" /> 更新</Button>
              )}
            </div>
            {activeTab === "source" ? (
              <div aria-labelledby="site-file-source-label" role="tabpanel">
                <Label id="site-file-source-label">
                  <a
                    className="text-primary underline-offset-4 hover:underline"
                    href="https://mustache.github.io/"
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    Mustache
                  </a>{" "}
                  テンプレート
                </Label>
                <div className="mt-2">
                  {siteFileEditorLanguage(draft.content_type) ? (
                    <AdminCodeEditor
                      ariaLabel="サイト ファイルの Mustache テンプレート"
                      code={draft.draft_content}
                      language={siteFileEditorLanguage(draft.content_type)!}
                      minHeight="28rem"
                      onChange={(event) => update({draft_content: event.target.value})}
                      placeholder="Mustache テンプレートを入力"
                    />
                  ) : (
                    <Textarea className="min-h-[28rem] font-mono text-sm" id="site-file-content" spellCheck={false} value={draft.draft_content} onChange={(event) => update({draft_content: event.target.value})} />
                  )}
                </div>
              </div>
            ) : (
              <div aria-live="polite" role="tabpanel">
                <Label>レンダリング結果</Label>
                <div className="mt-2">
                  {previewBusy ? (
                    <div className="flex min-h-[28rem] items-center justify-center rounded-[10px] border bg-muted/30 text-sm text-muted-foreground">プレビューをレンダリング中…</div>
                  ) : previewError ? (
                    <div className="min-h-[10rem] rounded-[10px] border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">{previewError}</div>
                  ) : preview && siteFileEditorLanguage(preview.content_type) ? (
                    <AdminCodeEditor ariaLabel="レンダリング済みサイト ファイルのプレビュー" code={preview.rendered_content} language={siteFileEditorLanguage(preview.content_type)!} minHeight="28rem" readOnly />
                  ) : preview ? (
                    <Textarea aria-label="レンダリング済みサイト ファイルのプレビュー" className="min-h-[28rem] bg-muted/60 font-mono text-sm" readOnly spellCheck={false} value={preview.rendered_content} />
                  ) : null}
                </div>
              </div>
            )}
            <details className="rounded-[10px] border bg-muted/20 p-3 text-sm">
              <summary className="cursor-pointer font-medium">テンプレート変数</summary>
              <div className="mt-2 grid gap-2 text-muted-foreground">
                <p>
                  このサイトの{" "}
                  <a
                    className="font-medium text-primary underline-offset-4 hover:underline"
                    href={PUBLIC_URLS.jsonFeed()}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    JSON Feed
                  </a>のトップレベル フィールドを使用できます（例: <code>{"{{title}}"}</code>、{" "}
                  <code>{"{{description}}"}</code>、{" "}
                  <code>{"{{home_page_url}}"}</code>）。
                </p>
                <p>
                  <code>items</code> には最新の公開済みアイテムが最大100件含まれます。
                  {" "}<code>pages</code> には最近更新された公開済みページが最大100件含まれます。
                  特別な 404 ページは除外されます。
                </p>
                <p><code>{"{{#items}}…{{/items}}"}</code> または <code>{"{{#pages}}…{{/pages}}"}</code> でループできます。各項目には <code>_loop.index</code>、<code>_loop.first</code>、<code>_loop.last</code> が含まれます。</p>
                <p>ヘルパーには <code>_site.origin</code>、<code>_site.json_feed_url</code>、<code>_site.rss_feed_url</code>、<code>_site.sitemap_url</code>、<code>_site.generated_at</code> があります。公開 API ドキュメントが利用できる場合、<code>_site.api_llms_full_url</code> にエージェント向けの URL が入ります。アイテム内では <code>_site.web_url</code>、<code>_site.images</code>、<code>_site.videos</code> を使用します。</p>
                <p>
                  <a
                    className="font-medium text-primary underline-offset-4 hover:underline"
                    href="https://mustache.github.io/"
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    Mustache
                  </a>{" "}
                  は既定で値をエスケープします。エスケープしない出力が明確に必要な場合にのみ、
                  三重の中括弧を使用してください。
                </p>
              </div>
            </details>
          </div>
        </section>
        <aside className="grid content-start gap-4">
          <section className="rounded-[14px] border bg-card p-5 shadow-xs">
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="site-file-name">ルートのファイル名</Label>
                <Input
                  aria-describedby={draft.filename
                    ? "site-file-name-help site-file-name-preview"
                    : "site-file-name-help"}
                  disabled={Boolean(record)}
                  id="site-file-name"
                  maxLength={SITE_FILE_MAX_NAME_LENGTH}
                  onChange={(event) => update({
                    filename: normalizeSiteFilenameInput(event.target.value),
                  })}
                  placeholder="例: security.txt"
                  required
                  value={draft.filename}
                />
                <p className="text-xs text-muted-foreground" id="site-file-name-help">
                  トップレベルのパスのみ指定できます。スラッシュは自動的に削除されます。
                </p>
                {draft.filename && (
                  <p className="text-xs font-medium" id="site-file-name-preview">/{draft.filename}</p>
                )}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="site-file-type">コンテンツ タイプ</Label>
                <select className="h-10 cursor-pointer rounded-md border bg-background px-3 text-sm" id="site-file-type" value={draft.content_type} onChange={(event) => update({content_type: event.target.value as SiteFileMediaType})}>
                  {SITE_FILE_MEDIA_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="site-file-visibility">公開状態</Label>
                <select
                  className="h-10 cursor-pointer rounded-md border bg-background px-3 text-sm"
                  id="site-file-visibility"
                  onChange={(event) => update({enabled: event.target.value === "published"})}
                  value={draft.enabled ? "published" : "draft"}
                >
                  <option value="draft">下書き</option>
                  <option value="published">公開済み</option>
                </select>
                <p className="text-xs text-muted-foreground">
                  下書きは非公開で保存されます。公開済みはレンダリング済みファイルを保存して配信します。
                </p>
              </div>
            </div>
          </section>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy || !changed && Boolean(record)} onClick={() => void save()}><SaveIcon aria-hidden="true" /> {record ? "ファイルを保存" : "ファイルを作成"}</Button>
            {record?.enabled && (record.mode === "generated" || record.date_published) && <Button render={<a href={record.url} target="_blank" rel="noreferrer" />} variant="outline"><ExternalLinkIcon aria-hidden="true" /> 表示</Button>}
            {record && !record.system && <Button disabled={busy} onClick={() => void remove()} variant="destructive"><Trash2Icon aria-hidden="true" /> 削除</Button>}
          </div>
          {record?.mode === "override" && record.generator && (
            <section className="mt-2 rounded-[14px] border bg-card p-5 shadow-xs">
              <div className="grid gap-3">
                <h2 className="font-semibold">既定のファイル</h2>
                <p className="text-sm text-muted-foreground">
                  このカスタマイズしたテンプレートを microfeed の組み込み
                  既定値に置き換えます。カスタムの下書きと公開版は削除されますが、
                  現在の公開状態は維持されます。
                </p>
                <div>
                  <Button disabled={busy} onClick={() => void reset()} variant="outline">
                    <RotateCcwIcon aria-hidden="true" /> 既定のファイルに復元
                  </Button>
                </div>
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
