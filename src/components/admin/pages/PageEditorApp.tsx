import {useCallback, useEffect, useRef, useState} from "react";
import {
  ExternalLinkIcon,
  SaveIcon,
  Trash2Icon,
} from "lucide-react";

import {preventCloseWhenChanged} from "@/client/BrowserUtils";
import {showToast} from "@/client/ToastUtils";
import {nativeWebMcpAvailable} from "@/client/webmcp/feature-detection";
import type {SavePageDraftInput} from "@/client/webmcp/schemas";
import {
  mergePageWebMcpDraft,
  pageWebMcpDraftEligible,
  type PageEditorDraft,
} from "@/client/webmcp/page-editor-state";
import AdminHelpLabel from "@/components/admin/shared/AdminHelpLabel";
import AdminRichEditor from "@/components/admin/shared/AdminRichEditor";
import {Button} from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Switch} from "@/components/ui/switch";
import {Textarea} from "@/components/ui/textarea";
import {ADMIN_URLS, PUBLIC_URLS} from "@/shared/StringUtils";
import {
  normalizePageSlugInput,
  PAGE_META_DESCRIPTION_MAX_LENGTH,
  PAGE_SLUG_MAX_LENGTH,
  pageNavigationEnabledForStatus,
  type PageRecord,
} from "@/shared/Pages";
import {WEBMCP_INTERACTION_HEADERS} from "@/shared/WebMcp";

type Draft = PageEditorDraft;

const EMPTY_PAGE: Draft = {
  content_html: "",
  meta_description: "",
  navigation_label: "",
  show_in_navigation: true,
  slug: "",
  status: "unpublished",
  title: "",
};

const PAGE_CREATED_TOAST_KEY = "microfeed.page-created";

type HelpTopic = "description" | "navigation" | "visibility";

function PageHelpDialog({
  onOpenChange,
  topic,
}: {
  onOpenChange: (open: boolean) => void;
  topic: HelpTopic | null;
}) {
  const content = topic === "description"
    ? {
        description: "この任意の要約がどのように公開されるか。",
        title: "検索とソーシャルの説明",
      }
    : topic === "visibility"
    ? {
        description: "このページをどのように見つけて開けるかを選択します。",
        title: "ページの公開範囲",
      }
    : {
        description: "有効なテーマがこのページをウェブサイトのナビゲーションに含めるかどうかを選択します。",
        title: "ページのナビゲーション",
      };
  return (
    <Dialog onOpenChange={onOpenChange} open={topic !== null}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{content.title}</DialogTitle>
          <DialogDescription>{content.description}</DialogDescription>
        </DialogHeader>
        {topic === "description" ? (
          <div className="grid gap-4 text-sm leading-relaxed">
            <p>
              プレーン テキストのみです。HTML や Markdown はレンダリングされません。
              最大 {PAGE_META_DESCRIPTION_MAX_LENGTH} 文字まで入力できます。
            </p>
            <section className="grid gap-2">
              <h3 className="font-medium">公開 HTML では</h3>
              <code className="block overflow-x-auto rounded-lg bg-muted px-3 py-2 text-xs">
                {'<meta name="description" content="A short summary of this Page.">'}
              </code>
              <p className="text-muted-foreground">
                検索エンジンやソーシャル プラットフォームは、このテキストを検索結果の
                スニペットやリンク プレビューに使用する場合があります。空の場合、microfeed は
                ページのコンテンツから抽出したプレーン テキストを使用します。
              </p>
            </section>
          </div>
        ) : topic === "visibility" ? (
          <div className="grid gap-4 text-sm leading-relaxed">
            <section className="grid gap-1">
              <h3 className="font-medium">公開済み</h3>
              <p className="text-muted-foreground">
                誰でもこのページを開けます。microfeed は公開検索や sitemap.xml、
                llms.txt などの生成される検出ファイルにこのページを含めます。
                ナビゲーションに表示するが有効な場合、ウェブサイトのナビゲーションにも
                表示されます。
              </p>
            </section>
            <section className="grid gap-1 border-t pt-4">
              <h3 className="font-medium">限定公開</h3>
              <p className="text-muted-foreground">
                直接 URL を知っている人は誰でもページを開けますが、microfeed はウェブサイトの
                ナビゲーション、公開検索、生成される sitemap.xml と llms.txt からは除外します。
                限定公開を選択すると、ナビゲーションに表示するがオフになります。
              </p>
            </section>
            <section className="grid gap-1 border-t pt-4">
              <h3 className="font-medium">下書き</h3>
              <p className="text-muted-foreground">
                ページは管理画面に保存されますが、公開ウェブサイトでは利用できません。
                ナビゲーションの設定は公開時に保持されます。
              </p>
            </section>
          </div>
        ) : (
          <div className="grid gap-5 text-sm leading-relaxed">
            <section className="grid gap-2">
              <h3 className="font-medium">公開ウェブサイトでは</h3>
              <p className="text-muted-foreground">
                ナビゲーションが有効な公開済みページは、format v2 テーマで利用できる
                <code className="mx-1 rounded bg-muted px-1 py-0.5">navigation_pages</code>
                データに追加されます。表示場所は有効なテーマが決定し、既定のテーマでは
                サイト ヘッダーに表示されます。
              </p>
              <p className="text-muted-foreground">
                限定公開のページはナビゲーションに表示できません。限定公開を選択すると、
                ナビゲーションに表示するがオフになり、変更できなくなります。
              </p>
              <p className="text-muted-foreground">
                リンクの順序を変更するには、ページ一覧画面に戻り、ウェブサイトの
                ナビゲーション内でこのページをドラッグしてください。
              </p>
            </section>
            <section className="grid gap-2 border-t pt-4">
              <h3 className="font-medium">RSS と JSON Feed では</h3>
              <p className="text-muted-foreground">
                ページのナビゲーションはウェブサイト専用です。
                ページやナビゲーション ラベルを公開 <a href={PUBLIC_URLS.rssFeed()} rel="noreferrer" target="_blank">RSS フィード</a> や <a href={PUBLIC_URLS.jsonFeed()} rel="noreferrer" target="_blank">JSON Feed</a> に追加するものではありません。
              </p>
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

async function responseJson(response: Response): Promise<any> {
  const data = await response.json().catch(() => ({})) as Record<string, any>;
  if (!response.ok) throw new Error(data.error ?? "ページの操作に失敗しました。");
  return data;
}

export default function PageEditorApp({
  page,
  themeSupportsPages,
}: {
  page?: PageRecord;
  themeSupportsPages: boolean;
}) {
  const initialDraft = page ?? EMPTY_PAGE;
  const [draft, setDraft] = useState<Draft>({
    ...initialDraft,
    show_in_navigation: pageNavigationEnabledForStatus(
      initialDraft.status,
      initialDraft.show_in_navigation,
    ),
  });
  const [changed, setChanged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [helpTopic, setHelpTopic] = useState<HelpTopic | null>(null);
  const [savedPage, setSavedPage] = useState<PageRecord | undefined>(page);
  const changedRef = useRef(false);
  const busyRef = useRef(false);
  const draftRef = useRef(draft);
  const isNotFoundPage = Boolean(page?.is_not_found_page);
  useEffect(() => preventCloseWhenChanged(() => changedRef.current), []);
  useEffect(() => {
    if (!page || window.sessionStorage.getItem(PAGE_CREATED_TOAST_KEY) !== page.id) {
      return;
    }
    window.sessionStorage.removeItem(PAGE_CREATED_TOAST_KEY);
    showToast("ページを作成しました。", "success");
  }, [page]);
  const markChanged = useCallback((value: boolean) => {
    changedRef.current = value;
    setChanged(value);
  }, []);
  const update = (value: Partial<Draft>) => {
    setDraft((current) => {
      const next = {...current, ...value};
      draftRef.current = next;
      return next;
    });
    markChanged(true);
  };

  const persistDraft = useCallback(async (
    nextDraft: Draft,
    options: {signal?: AbortSignal; webMcp?: boolean} = {},
  ): Promise<PageRecord> => {
    if (busyRef.current) {
      throw new Error("A Page save is already in progress.");
    }
    if (!nextDraft.title.trim()) {
      throw new Error("ページのタイトルを入力してください。");
    }
    if (!isNotFoundPage && !nextDraft.slug.trim()) {
      throw new Error("about などの URL パスを入力してください。");
    }
    if (
      !isNotFoundPage && nextDraft.show_in_navigation &&
      !nextDraft.navigation_label.trim()
    ) {
      throw new Error(
        "ナビゲーション ラベルを入力するか、ナビゲーションに表示するをオフにしてください。",
      );
    }
    if (
      !isNotFoundPage && !themeSupportsPages &&
      nextDraft.status !== "unpublished"
    ) {
      throw new Error(
        "このページを公開する前に format v2 テーマを有効化してください。",
      );
    }
    busyRef.current = true;
    setBusy(true);
    try {
      const saved = await responseJson(await fetch(
        page ? ADMIN_URLS.ajaxPage(page.id) : ADMIN_URLS.ajaxPages(),
        {
          body: JSON.stringify(nextDraft),
          headers: {
            "content-type": "application/json",
            ...(options.webMcp ? WEBMCP_INTERACTION_HEADERS : {}),
          },
          method: page ? "PUT" : "POST",
          signal: options.signal,
        },
      )) as PageRecord;
      markChanged(false);
      draftRef.current = saved;
      setDraft(saved);
      setSavedPage(saved);
      return saved;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [isNotFoundPage, markChanged, page, themeSupportsPages]);

  const save = async () => {
    try {
      const saved = await persistDraft(draft);
      if (!page) {
        window.sessionStorage.setItem(PAGE_CREATED_TOAST_KEY, saved.id);
        window.location.assign(ADMIN_URLS.editPage(saved.id));
      } else {
        showToast("ページを保存しました。", "success");
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : "ページの操作に失敗しました。", "error");
    }
  };

  useEffect(() => {
    const eligible = pageWebMcpDraftEligible({
      draftStatus: draft.status,
      isNotFoundPage,
      savedStatus: page ? savedPage?.status : undefined,
    });
    if (!eligible || !nativeWebMcpAvailable()) return;
    const controller = new AbortController();
    void import("@/client/webmcp/editor-tools").then(
      ({registerPageDraftTool}) => registerPageDraftTool(
        controller.signal,
        async (input: SavePageDraftInput, signal) => {
          const current = draftRef.current;
          if (
            current.status !== "unpublished" ||
            (page && savedPage?.status !== "unpublished")
          ) {
            throw new Error(
              "WebMCP can save only the visible unpublished Page.",
            );
          }
          const next = mergePageWebMcpDraft(current, input);
          draftRef.current = next;
          setDraft(next);
          markChanged(true);
          const saved = await persistDraft(next, {signal, webMcp: true});
          const editorUrl = new URL(
            ADMIN_URLS.editPage(saved.id),
            window.location.origin,
          ).toString();
          if (!page) {
            window.sessionStorage.setItem(PAGE_CREATED_TOAST_KEY, saved.id);
            setTimeout(() => window.location.assign(editorUrl), 0);
          } else {
            showToast("ページを保存しました。", "success");
          }
          return {
            content_html: saved.content_html,
            editor_url: editorUrl,
            id: saved.id,
            meta_description: saved.meta_description ?? "",
            navigation_label: saved.navigation_label,
            show_in_navigation: saved.show_in_navigation,
            slug: saved.slug,
            status: "unpublished",
            title: saved.title,
          };
        },
      ),
    ).catch((error) => {
      if (!controller.signal.aborted) {
        controller.abort();
        console.warn(error);
      }
    });
    return () => controller.abort();
  }, [
    draft.status,
    isNotFoundPage,
    markChanged,
    page,
    persistDraft,
    savedPage?.status,
  ]);

  const remove = async () => {
    if (!page || !window.confirm(`「${page.title}」を削除しますか？古いパスは予約されたまま残ります。`)) return;
    setBusy(true);
    try {
      await responseJson(await fetch(ADMIN_URLS.ajaxPage(page.id), {method: "DELETE"}));
      window.location.assign(ADMIN_URLS.pages());
    } catch (error) {
      showToast(error instanceof Error ? error.message : "ページを削除できませんでした。", "error");
      setBusy(false);
    }
  };

  return (
    <>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="rounded-[14px] border bg-card p-5 shadow-xs">
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="page-title">タイトル</Label>
            <Input id="page-title" value={draft.title} onChange={(event) => update({title: event.target.value})} />
          </div>
          <AdminRichEditor
            label="ページの内容"
            value={draft.content_html}
            onChange={(value: string) => update({content_html: value})}
          />
          <div className="grid gap-2">
            <AdminHelpLabel
              id="page-description-label"
              onClick={() => setHelpTopic("description")}
            >
              検索とソーシャルの説明
            </AdminHelpLabel>
            <Textarea
              aria-describedby="page-description-help page-description-count"
              aria-labelledby="page-description-label"
              id="page-description"
              maxLength={PAGE_META_DESCRIPTION_MAX_LENGTH}
              onChange={(event) => update({meta_description: event.target.value})}
              value={draft.meta_description ?? ""}
            />
            <div className="flex items-start justify-between gap-4 text-xs text-muted-foreground">
              <p id="page-description-help">検索結果やリンク プレビュー用のプレーン テキスト。</p>
              <p className="shrink-0 tabular-nums" id="page-description-count">
                {(draft.meta_description ?? "").length}/{PAGE_META_DESCRIPTION_MAX_LENGTH}
              </p>
            </div>
          </div>
        </div>
      </section>
      <aside className="grid content-start gap-4">
        <section className="rounded-[14px] border bg-card p-5 shadow-xs">
          <div className="grid gap-4">
            {isNotFoundPage ? (
              <div className="grid gap-2 text-sm">
                <p className="font-medium">既定の 404 ページ</p>
                <p className="text-muted-foreground">
                  <code>/404/</code> でプレビューできます。公開ウェブサイトで存在しない URL は、
                  このコンテンツを 404 レスポンスで表示します。パス、公開状態、
                  ナビゲーションからの除外、削除保護は固定されています。
                </p>
              </div>
            ) : (
              <>
                <div className="grid gap-2">
                  <AdminHelpLabel
                    id="page-status-label"
                    onClick={() => setHelpTopic("visibility")}
                  >
                    公開範囲
                  </AdminHelpLabel>
                  <select
                    aria-labelledby="page-status-label"
                    className="h-10 cursor-pointer rounded-md border bg-background px-3 text-sm"
                    id="page-status"
                    value={draft.status}
                    onChange={(event) => {
                      const status = event.target.value as Draft["status"];
                      update({
                        show_in_navigation: pageNavigationEnabledForStatus(
                          status,
                          draft.show_in_navigation,
                        ),
                        status,
                      });
                    }}
                  >
                    <option value="published" disabled={!themeSupportsPages}>公開済み</option>
                    <option value="unlisted" disabled={!themeSupportsPages}>限定公開</option>
                    <option value="unpublished">下書き</option>
                  </select>
                  {!themeSupportsPages && <p className="text-xs text-muted-foreground">format v2 テーマを有効化すると公開できるようになります。</p>}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="page-slug">
                    URL パス <span aria-hidden="true" className="text-destructive">*</span>
                  </Label>
                  <Input
                    aria-describedby={draft.slug
                      ? "page-slug-help page-slug-preview"
                      : "page-slug-help"}
                    id="page-slug"
                    maxLength={PAGE_SLUG_MAX_LENGTH}
                    onChange={(event) => update({slug: normalizePageSlugInput(event.target.value)})}
                    placeholder="例: about"
                    required
                    value={draft.slug}
                  />
                  <p className="text-xs text-muted-foreground" id="page-slug-help">
                    トップレベルのパスのみ指定できます。スラッシュは自動的に削除されます。
                  </p>
                  {draft.slug && (
                    <p className="text-xs font-medium" id="page-slug-preview">/{draft.slug}/</p>
                  )}
                </div>
              </>
            )}
          </div>
        </section>
        {!isNotFoundPage && (
          <section className="rounded-[14px] border bg-card p-5 shadow-xs">
            <AdminHelpLabel
              className="mb-4 text-base font-semibold"
              onClick={() => setHelpTopic("navigation")}
            >
              ナビゲーション
            </AdminHelpLabel>
            <div className="grid gap-4">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="page-navigation">ナビゲーションに表示する</Label>
                <Switch
                  checked={draft.show_in_navigation}
                  disabled={draft.status === "unlisted"}
                  id="page-navigation"
                  onCheckedChange={(checked) => update({show_in_navigation: checked})}
                />
              </div>
              {draft.status === "unlisted" && (
                <p className="text-xs text-muted-foreground">
                  限定公開のページはウェブサイトのナビゲーションに表示されません。
                </p>
              )}
              <div className="grid gap-2">
                <Label htmlFor="page-navigation-label">
                  ナビゲーション ラベル
                  {draft.show_in_navigation && (
                    <span aria-hidden="true" className="text-destructive"> *</span>
                  )}
                </Label>
                <Input
                  disabled={!draft.show_in_navigation}
                  id="page-navigation-label"
                  onChange={(event) => update({navigation_label: event.target.value})}
                  placeholder="例: About"
                  required={draft.show_in_navigation}
                  value={draft.navigation_label}
                />
                <p className="text-xs text-muted-foreground">テーマのナビゲーションでこのページに表示される短いテキスト。</p>
              </div>
            </div>
          </section>
        )}
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !changed && Boolean(page)} onClick={() => void save()}>
            <SaveIcon aria-hidden="true" /> {page ? "ページを保存" : "ページを作成"}
          </Button>
          {savedPage && savedPage.status !== "unpublished" && <Button render={<a href={savedPage.url} target="_blank" rel="noreferrer" />} variant="outline"><ExternalLinkIcon aria-hidden="true" /> 表示</Button>}
          {page && !isNotFoundPage && <Button disabled={busy} onClick={() => void remove()} variant="destructive"><Trash2Icon aria-hidden="true" /> 削除</Button>}
        </div>
      </aside>
      </div>
      <PageHelpDialog
        onOpenChange={(open) => {
          if (!open) setHelpTopic(null);
        }}
        topic={helpTopic}
      />
    </>
  );
}
