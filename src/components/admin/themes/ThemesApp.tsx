import {useEffect, useState, type ReactNode} from "react";
import {CircleHelpIcon, CopyIcon, SearchIcon} from "lucide-react";

import {showToast} from "@/client/ToastUtils";
import ThemeInstallHelpDialog from "@/components/admin/themes/ThemeInstallHelpDialog";
import ThemePreviewDialog from "@/components/admin/themes/ThemePreviewDialog";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {ADMIN_URLS} from "@/shared/StringUtils";
import {
  MICROFEED_MANAGE_COMMAND,
  managementCommand,
} from "@/shared/ManagementCli";
import type {
  BuiltInThemeGroup,
  ThemeAdminTab,
  ThemeListResponse,
  ThemeListSort,
  ThemeState,
  ThemeVersionSummary,
} from "@/shared/themes/ThemeContract";

interface Props {
  initialListing: ThemeListResponse;
  initialQuery: string;
  initialSort: ThemeListSort;
  initialTab: ThemeAdminTab;
  instanceName: string;
  siteUrl: string;
}

interface Preview {
  description?: string;
  hasPreviewFixture: boolean;
  label: string;
  supportsPagesAndSearch: boolean;
  url: string;
}

async function requestJson(url: string, init?: RequestInit): Promise<any> {
  const response = await fetch(url, {
    ...init,
    headers: {"content-type": "application/json", ...init?.headers},
  });
  const body = await response.json().catch(() => ({})) as Record<string, any>;
  if (!response.ok) throw new Error(body.error ?? "テーマの操作に失敗しました。");
  return body;
}

function Status({theme, state}: {state: ThemeState; theme: ThemeVersionSummary}) {
  if (state.activeThemeId === theme.id) {
    return <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs text-emerald-800">有効</span>;
  }
  if (state.previousThemeId === theme.id) {
    return <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-800">以前のバージョン</span>;
  }
  return <span className="rounded-full bg-muted px-2 py-1 text-xs">無効</span>;
}

function InstalledAt({value}: {value: string}) {
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/u.test(value)
    ? `${value.replace(" ", "T")}Z`
    : value;
  const date = new Date(normalized);
  const valid = !Number.isNaN(date.getTime());
  return (
    <p className="mt-1 text-xs text-muted-foreground">
      インストール日時: {" "}
      <time dateTime={valid ? date.toISOString() : value}>
        {valid
          ? new Intl.DateTimeFormat(undefined, {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(date)
          : value}
      </time>
    </p>
  );
}

function originThemeLabel(theme: ThemeVersionSummary): string {
  if (!theme.originThemeId) return "—";
  if (theme.originThemeName && theme.originThemeVersion) {
    return `${theme.originThemeName} · ${theme.originThemeVersion}`;
  }
  return "元のバージョンは利用できなくなりました";
}

interface VersionCardProps {
  builtIn?: boolean;
  builtInSource?: string | null;
  busy: boolean;
  children?: ReactNode;
  copy: (value: string) => Promise<void>;
  currentVersion?: string | null;
  instanceName: string;
  onActivate: (theme: ThemeVersionSummary) => void;
  onCreateVersion: (themeId: string) => void;
  onDelete: (theme: ThemeVersionSummary) => void;
  onPreview: (theme: ThemeVersionSummary) => void;
  siteUrl: string;
  state: ThemeState;
  theme: ThemeVersionSummary;
}

function VersionCard({
  builtIn = false,
  builtInSource,
  busy,
  children,
  copy,
  currentVersion,
  instanceName,
  onActivate,
  onCreateVersion,
  onDelete,
  onPreview,
  siteUrl,
  state,
  theme,
}: VersionCardProps) {
  const canUpdate = builtIn || Boolean(theme.sourceUrl || theme.sourcePath);
  const updateCommand = builtIn && builtInSource
    ? managementCommand(`theme install ${builtInSource} --instance ${instanceName}`)
    : managementCommand(`theme update ${theme.id} --instance ${instanceName}`);
  const exportCommand = managementCommand(
    `theme export ${theme.id} --instance ${instanceName} ` +
      `--output ~/microfeed-themes/${theme.packageId}-${theme.version} --git`,
  );
  const updatePrompt = builtIn
    ? `${siteUrl} の ${theme.packageId} テーマを最新の組み込みバージョンに更新してください。${MICROFEED_MANAGE_COMMAND} を使用し、必要なら既存のサイトに接続し、更新版は非アクティブでインストールし、有効化する前に確認を求め、その後サイトを確認してください。`
    : `${siteUrl} のテーマを ${theme.sourceUrl ?? theme.sourcePath} の最新バージョンに更新してください。${MICROFEED_MANAGE_COMMAND} を使用し、必要なら既存のサイトに接続し、更新版は非アクティブでインストールし、有効化する前に確認を求め、その後サイトを確認してください。`;
  const exportPrompt =
    `${siteUrl} からインストール済みのテーマ ${theme.packageId}@${theme.version}（ID ${theme.id}）を、開発を続けられる独立したローカルのテーマリポジトリに正確にエクスポートしてください。${MICROFEED_MANAGE_COMMAND} を使用し、必要なら既存のサイトに接続し、エクスポート結果を確認し、コミットや公開の前に停止してください。`;
  return (
    <article className="rounded-xl border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium">{theme.name}</h3>
            {builtIn && (
              <span className="rounded-full bg-blue-100 px-2 py-1 text-xs text-blue-800">
                組み込み
              </span>
            )}
            {currentVersion === theme.version && (
              <span className="rounded-full bg-violet-100 px-2 py-1 text-xs text-violet-800">
                現在のリリース
              </span>
            )}
            {builtIn && theme.manifest.previewFixture && (
              <span className="rounded-full bg-cyan-100 px-2 py-1 text-xs text-cyan-800">
                デモコンテンツ
              </span>
            )}
            <Status state={state} theme={theme} />
          </div>
          <code className="text-xs text-muted-foreground">
            {theme.packageId}@{theme.version}
          </code>
          <InstalledAt value={theme.createdAt} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => onCreateVersion(theme.id)} variant="outline">
            新しいバージョンを作成
          </Button>
          <Button onClick={() => onPreview(theme)} variant="outline">プレビュー</Button>
          <Button
            disabled={busy || state.activeThemeId === theme.id}
            onClick={() => onActivate(theme)}
          >
            有効化
          </Button>
          {!builtIn && (
            <Button
              disabled={busy || state.activeThemeId === theme.id}
              onClick={() => onDelete(theme)}
              variant="destructive"
            >
              削除
            </Button>
          )}
        </div>
      </div>

      {theme.manifest.description && (
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {theme.manifest.description}
        </p>
      )}

      {builtIn && (
        <p className="mt-3 rounded-lg bg-muted/60 p-3 text-xs leading-5 text-muted-foreground">
          この組み込みテーマは現在の microfeed リリースによって管理され、デプロイ時に同期されます。変更するにはカスタムバージョンを作成してください。
        </p>
      )}

      <details className="mt-3 border-t pt-3 text-xs">
        <summary className="cursor-pointer font-medium text-muted-foreground">詳細</summary>
        <dl className="mt-3 grid gap-1 text-muted-foreground md:grid-cols-2">
          <div><dt className="inline font-medium text-foreground">作者: </dt><dd className="inline">{theme.manifest.author}</dd></div>
          <div><dt className="inline font-medium text-foreground">ライセンス: </dt><dd className="inline">{theme.manifest.license}</dd></div>
          <div><dt className="inline font-medium text-foreground">互換性: </dt><dd className="inline">{theme.manifest.microfeed}</dd></div>
          <div><dt className="inline font-medium text-foreground">アセット: </dt><dd className="inline">{theme.assetCount}</dd></div>
          <div><dt className="inline font-medium text-foreground">デモコンテンツ: </dt><dd className="inline">{theme.manifest.previewFixture ? "あり" : "なし"}</dd></div>
          <div><dt className="inline font-medium text-foreground">ソース: </dt><dd className="inline break-all">{theme.sourceUrl ?? theme.sourcePath ?? theme.sourceKind}</dd></div>
          <div><dt className="inline font-medium text-foreground">コミット: </dt><dd className="inline break-all">{theme.sourceCommit ?? "—"}</dd></div>
          <div><dt className="inline font-medium text-foreground">元のテーマ: </dt><dd className="inline">{originThemeLabel(theme)}</dd></div>
          <div className="md:col-span-2"><dt className="inline font-medium text-foreground">チェックサム: </dt><dd className="inline break-all">{theme.checksumSha256}</dd></div>
        </dl>
        <div className="mt-4 grid gap-3">
          {canUpdate && (
            <div className="rounded-lg border bg-muted/50 p-3">
              <p className="mb-2 text-muted-foreground">
                <strong className="text-foreground">AI コーディングエージェントで更新:</strong>{" "}
                {builtIn
                  ? "現在の組み込みリリースを非アクティブなバージョンとしてインストールします。有効化する前にプレビューしてください。"
                  : "元のソースを確認し、より新しい SemVer を別の非アクティブなバージョンとしてインストールします。"}
              </p>
              <div className="flex items-center gap-2 rounded-lg bg-muted p-2">
                <p className="min-w-0 flex-1 font-mono text-xs leading-5">{updatePrompt}</p>
                <Button aria-label="更新プロンプトをコピー" onClick={() => copy(updatePrompt)} size="icon-sm" variant="ghost">
                  <CopyIcon />
                </Button>
              </div>
              <details className="mt-2">
                <summary className="cursor-pointer text-muted-foreground">手動の CLI コマンド</summary>
                <div className="mt-2 flex items-center gap-2 rounded-lg bg-muted p-2">
                  <code className="min-w-0 flex-1 overflow-x-auto">{updateCommand}</code>
                  <Button aria-label="更新コマンドをコピー" onClick={() => copy(updateCommand)} size="icon-sm" variant="ghost">
                    <CopyIcon />
                  </Button>
                </div>
              </details>
            </div>
          )}
          <div className="rounded-lg border bg-muted/50 p-3">
            <p className="mb-2 text-muted-foreground">
              <strong className="text-foreground">AI コーディングエージェントでエクスポート:</strong>{" "}
              インストール済みのパッケージと継承されたアセットを、バックアップや開発継続のため独立したディレクトリに書き出します。エクスポートしても公開サイトは変更されません。
            </p>
            <div className="flex items-center gap-2 rounded-lg bg-muted p-2">
              <p className="min-w-0 flex-1 font-mono text-xs leading-5">{exportPrompt}</p>
              <Button aria-label="エクスポートプロンプトをコピー" onClick={() => copy(exportPrompt)} size="icon-sm" variant="ghost">
                <CopyIcon />
              </Button>
            </div>
            <details className="mt-2">
              <summary className="cursor-pointer text-muted-foreground">手動の CLI コマンド</summary>
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-muted p-2">
                <code className="min-w-0 flex-1 overflow-x-auto">{exportCommand}</code>
                <Button aria-label="エクスポートコマンドをコピー" onClick={() => copy(exportCommand)} size="icon-sm" variant="ghost">
                  <CopyIcon />
                </Button>
              </div>
            </details>
          </div>
        </div>
      </details>
      {children}
    </article>
  );
}

function currentBuiltInVersion(group: BuiltInThemeGroup): ThemeVersionSummary {
  return group.versions.find(({version}) => version === group.currentVersion) ??
    group.versions[0]!;
}

export default function ThemesApp({
  initialListing,
  initialQuery,
  initialSort,
  initialTab,
  instanceName,
  siteUrl,
}: Props) {
  const [listing, setListing] = useState(initialListing);
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<ThemeListSort>(initialSort);
  const [page, setPage] = useState(initialListing.pagination.page);
  const [tab, setTab] = useState<ThemeAdminTab>(initialTab);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);

  useEffect(() => {
    const parameters = new URLSearchParams({tab});
    if (tab === "custom") {
      if (query.trim()) parameters.set("q", query.trim());
      if (sort !== "status") parameters.set("sort", sort);
      if (page !== 1) parameters.set("page", String(page));
    }
    window.history.replaceState(null, "", `${window.location.pathname}?${parameters}`);
    if (tab === "built-in") {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      try {
        const next = await requestJson(
          `${ADMIN_URLS.ajaxThemes()}?${parameters}`,
          {signal: controller.signal},
        ) as ThemeListResponse;
        setListing(next);
      } catch (error) {
        if (!controller.signal.aborted) {
          showToast(error instanceof Error ? error.message : "テーマを読み込めませんでした。", "error");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [page, query, sort, tab]);

  const run = async (operation: () => Promise<void>) => {
    setBusy(true);
    try {
      await operation();
    } catch (error) {
      showToast(error instanceof Error ? error.message : "テーマの操作に失敗しました。", "error");
      setBusy(false);
    }
  };
  const createVersion = (themeId: string) => run(async () => {
    const {draft} = await requestJson(ADMIN_URLS.ajaxThemes(), {
      body: JSON.stringify({action: "customize", originKind: "theme", themeId}),
      method: "POST",
    });
    window.location.assign(ADMIN_URLS.themeDraft(draft.id));
  });
  const activate = (theme: ThemeVersionSummary) => {
    const details = [
      `${theme.packageId}@${theme.version} を有効化しますか？`,
      `ソース: ${theme.sourceUrl ?? theme.sourceKind}`,
      theme.originThemeId ? `元のテーマ: ${originThemeLabel(theme)}` : null,
      theme.sourceCommit ? `コミット: ${theme.sourceCommit}` : null,
      `チェックサム: ${theme.checksumSha256}`,
    ].filter(Boolean).join("\n");
    if (!window.confirm(details)) return;
    run(async () => {
      await requestJson(ADMIN_URLS.ajaxThemes(), {
        body: JSON.stringify({action: "activate", themeId: theme.id}),
        method: "POST",
      });
      window.location.reload();
    });
  };
  const deleteTheme = (theme: ThemeVersionSummary) => {
    if (!window.confirm(`テーマ ${theme.id} を削除しますか？\n\n${theme.packageId}@${theme.version}`)) return;
    run(async () => {
      await requestJson(ADMIN_URLS.ajaxTheme(theme.id), {method: "DELETE"});
      window.location.reload();
    });
  };
  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    showToast("クリップボードにコピーしました。", "success");
  };
  const previewTheme = (theme: ThemeVersionSummary) => setPreview({
    description: theme.manifest.description,
    hasPreviewFixture: Boolean(theme.manifest.previewFixture),
    label: `${theme.name} ${theme.version}`,
    supportsPagesAndSearch: theme.manifest.formatVersion === 2,
    url: ADMIN_URLS.ajaxThemePreview(theme.id),
  });
  const openTab = (next: ThemeAdminTab) => {
    setPage(1);
    setTab(next);
  };
  const tabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    current: ThemeAdminTab,
  ) => {
    let next: ThemeAdminTab | null = null;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      next = current === "built-in" ? "custom" : "built-in";
    } else if (event.key === "Home") {
      next = "built-in";
    } else if (event.key === "End") {
      next = "custom";
    }
    if (!next) return;
    event.preventDefault();
    openTab(next);
    document.getElementById(`${next}-theme-tab`)?.focus();
  };

  const cardProps = {
    busy,
    copy,
    instanceName,
    onActivate: activate,
    onCreateVersion: createVersion,
    onDelete: deleteTheme,
    onPreview: previewTheme,
    siteUrl,
    state: listing.state,
  };

  return (
    <div className="grid gap-5">
      <p className="rounded-xl border bg-muted/30 p-4 text-sm text-muted-foreground">
        テーマの更新とエクスポートには、以下のプロンプトを Codex や Claude Code など、シェルコマンドを実行できるローカルの AI コーディングエージェントにコピーしてください。手動の CLI コマンドは各テーマの詳細から引き続き利用できます。
      </p>
      <section className="rounded-[14px] border bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">テーマ</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              管理されている組み込みデザインをプレビューするか、不変のカスタムバージョンを作成してインストールできます。
            </p>
          </div>
          <Button onClick={() => setInstallHelpOpen(true)} variant="outline">
            <CircleHelpIcon aria-hidden="true" />
            テーマのインストール方法
          </Button>
        </div>

        <div aria-label="テーマの種類" className="mt-5 flex gap-2 border-b" role="tablist">
          <Button
            aria-controls="built-in-theme-panel"
            aria-selected={tab === "built-in"}
            className="rounded-b-none"
            id="built-in-theme-tab"
            onKeyDown={(event) => tabKeyDown(event, "built-in")}
            onClick={() => openTab("built-in")}
            role="tab"
            tabIndex={tab === "built-in" ? 0 : -1}
            variant={tab === "built-in" ? "default" : "ghost"}
          >
            組み込みテーマ（{listing.counts.builtInThemes} 件 ·{" "}
            {listing.counts.builtInVersions} バージョン）
          </Button>
          <Button
            aria-controls="custom-theme-panel"
            aria-selected={tab === "custom"}
            className="rounded-b-none"
            id="custom-theme-tab"
            onKeyDown={(event) => tabKeyDown(event, "custom")}
            onClick={() => openTab("custom")}
            role="tab"
            tabIndex={tab === "custom" ? 0 : -1}
            variant={tab === "custom" ? "default" : "ghost"}
          >
            カスタムテーマ（{listing.counts.customVersions} バージョン）
          </Button>
        </div>

        {tab === "built-in" && (
          <div aria-labelledby="built-in-theme-tab" className="mt-5 grid gap-3" id="built-in-theme-panel" role="tabpanel">
            <p className="text-sm text-muted-foreground">
              組み込みテーマは現在の microfeed リリースから同期されます。更新は非アクティブな状態でインストールされ、有効化するまで公開サイトは変更されません。
            </p>
            {listing.builtInGroups.length === 0 && (
              <div className="rounded-xl border border-dashed p-10 text-center">
                <h3 className="font-medium">組み込みテーマがインストールされていません</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  デプロイを実行すると組み込みカタログが同期されます。
                </p>
              </div>
            )}
            {listing.builtInGroups.map((group) => {
              const current = currentBuiltInVersion(group);
              const history = group.versions.filter(({id}) => id !== current.id);
              return (
                <VersionCard {...cardProps} builtIn builtInSource={group.source} currentVersion={group.currentVersion} key={group.packageId} theme={current}>
                  {history.length > 0 && (
                    <details className="mt-4 border-t pt-3">
                      <summary className="cursor-pointer text-sm font-medium text-muted-foreground">
                        バージョン履歴（{history.length}）
                      </summary>
                      <div className="mt-3 grid gap-3">
                        {history.map((theme) => (
                          <VersionCard {...cardProps} builtIn builtInSource={group.source} currentVersion={group.currentVersion} key={theme.id} theme={theme} />
                        ))}
                      </div>
                    </details>
                  )}
                </VersionCard>
              );
            })}
          </div>
        )}

        {tab === "custom" && (
          <div aria-labelledby="custom-theme-tab" className="mt-5 grid gap-5" id="custom-theme-panel" role="tabpanel">
            {listing.drafts.length > 0 && (
              <section className="rounded-xl border p-4">
                <div>
                  <h3 className="font-semibold">バージョン下書き</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    下書きスロット {listing.drafts.length} / {listing.limits.drafts} を使用中です。
                  </p>
                </div>
                <div className="mt-4 grid gap-3">
                  {listing.drafts.map((draft) => (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4" key={draft.id}>
                      <div>
                        <div className="font-medium">{draft.name}</div>
                        <code className="text-xs text-muted-foreground">{draft.packageId}@{draft.version}</code>
                      </div>
                      <Button render={<a href={ADMIN_URLS.themeDraft(draft.id)} />} variant="outline">下書きを編集</Button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section>
              <div>
                <h3 className="font-semibold">インストール済みのカスタムバージョン</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  カスタムテーマのバージョンを {listing.counts.customVersions} / {listing.limits.customInstalled}{" "}
                  使用しています。組み込みテーマはこの上限に含まれません。
                </p>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_14rem]">
                <label className="relative">
                  <span className="sr-only">カスタムテーマを検索</span>
                  <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    maxLength={100}
                    onChange={(event) => {setQuery(event.target.value); setPage(1);}}
                    placeholder="名前、パッケージ、バージョン、作者、ソースで検索"
                    type="search"
                    value={query}
                  />
                </label>
                <label>
                  <span className="sr-only">カスタムテーマの並び順</span>
                  <select
                    className="h-10 w-full cursor-pointer rounded-[10px] border border-input bg-background px-3 text-sm"
                    onChange={(event) => {setSort(event.target.value as ThemeListSort); setPage(1);}}
                    value={sort}
                  >
                    <option value="status">ステータス</option>
                    <option value="installed-desc">インストールが新しい順</option>
                    <option value="installed-asc">インストールが古い順</option>
                    <option value="name-asc">名前（A–Z）</option>
                    <option value="name-desc">名前（Z–A）</option>
                  </select>
                </label>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
                <p>{loading ? "更新中…" : `${listing.pagination.total} 件`}</p>
                {listing.pagination.totalPages > 0 && <p>{listing.pagination.page} / {listing.pagination.totalPages} ページ</p>}
              </div>
              <div className="mt-4 grid gap-3">
                {listing.customThemes.length === 0 && (
                  <div className="rounded-xl border border-dashed p-10 text-center">
                    <h3 className="font-medium">カスタムテーマが見つかりません</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      組み込みテーマからバージョンを作成するか、信頼できるテーマパッケージをインストールしてください。
                    </p>
                  </div>
                )}
                {listing.customThemes.map((theme) => <VersionCard {...cardProps} key={theme.id} theme={theme} />)}
              </div>
              {listing.pagination.totalPages > 1 && (
                <nav aria-label="カスタムテーマのページ" className="mt-5 flex justify-between gap-3">
                  <Button disabled={loading || listing.pagination.page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} variant="outline">前へ</Button>
                  <Button disabled={loading || listing.pagination.page >= listing.pagination.totalPages} onClick={() => setPage((value) => value + 1)} variant="outline">次へ</Button>
                </nav>
              )}
            </section>
          </div>
        )}
      </section>

      <ThemeInstallHelpDialog instanceName={instanceName} onOpenChange={setInstallHelpOpen} open={installHelpOpen} />

      {preview && (
        <ThemePreviewDialog
          description={preview.description}
          hasPreviewFixture={preview.hasPreviewFixture}
          label={preview.label}
          onOpenChange={(open) => {if (!open) setPreview(null);}}
          open
          previewUrl={preview.url}
          supportsPagesAndSearch={preview.supportsPagesAndSearch}
        />
      )}
    </div>
  );
}
