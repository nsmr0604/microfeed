import {useEffect, useRef, useState} from "react";

import {preventCloseWhenChanged} from "@/client/BrowserUtils";
import {showToast} from "@/client/ToastUtils";
import ThemeBundleEditor, {
  type ThemeEditorLinks,
} from "@/components/admin/code-editor/ThemeBundleEditor";
import AdminDialog from "@/components/admin/shared/AdminDialog";
import AdminHelpLabel from "@/components/admin/shared/AdminHelpLabel";
import AdminRadioGroup from "@/components/admin/shared/AdminRadioGroup";
import ThemePreviewDialog from "@/components/admin/themes/ThemePreviewDialog";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import {ADMIN_URLS} from "@/shared/StringUtils";
import {manifestWithTagTemplates} from "@/shared/themes/ThemeTags";
import {
  DEFAULT_THEME_SEARCH_ITEM_DESTINATION,
  THEME_DESCRIPTION_MAX_LENGTH,
  type ThemeDraft,
  type ThemeManifestV1,
  type ThemeSearchItemDestination,
} from "@/shared/themes/ThemeContract";

interface Props {
  draft: ThemeDraft;
  themeEditorLinks: ThemeEditorLinks;
}

type ThemeFieldKey = "author" | "description" | "license" | "microfeed" | "name" | "packageId" | "version";
type ThemeManifestUpdates = Partial<Record<ThemeFieldKey, string>> & {
  searchItemDestination?: ThemeSearchItemDestination;
};

const THEME_FIELD_HELP: Record<ThemeFieldKey, {description: string; label: string}> = {
  author: {
    description: "このバージョンの作成者である個人または組織を記載します。適切な場合は上流のクレジットを維持し、ローカルで派生させたデザインの場合は所有者名を記載してください。",
    label: "作成者",
  },
  description: {
    description: "このテーマがどのような用途に適しているか、対応する主要なコンテンツやウェブサイト機能を簡潔に説明します。インストール済みテーマ一覧に表示されます。",
    label: "短い説明",
  },
  license: {
    description: "このテーマの使用、変更、共有が可能な条件を示します。AGPL-3.0 や MIT などの標準的な SPDX 識別子を使用してください。",
    label: "ライセンス",
  },
  microfeed: {
    description: "互換性のある microfeed リリースを npm 形式のセマンティックバージョン範囲で指定します。インストールと有効化では、稼働中のサイトと互換性のないバージョンは拒否されます。",
    label: "microfeed 互換性",
  },
  name: {
    description: "管理画面に表示される、人が読みやすいテーマ名です。必須項目で、安定したパッケージ ID とは独立して変更できます。",
    label: "名前",
  },
  packageId: {
    description: "同じ系統のバージョン間で共有される、機械可読の安定した識別子です。管理画面から作成した下書きでは読み取り専用のため、下書きをインストールすると別のパッケージではなく新しいバージョンが作成されます。",
    label: "パッケージ ID",
  },
  version: {
    description: "必須のセマンティックバージョンで、MAJOR.MINOR.PATCH の形式で指定します。パッケージ ID とバージョンで 1 つの不変なインストールを識別するため、まだインストールされていないバージョンを選択してください。",
    label: "バージョン",
  },
};

function ThemeFieldLabel({
  field,
  onExplain,
  required = false,
}: {
  field: ThemeFieldKey;
  onExplain: (field: ThemeFieldKey) => void;
  required?: boolean;
}) {
  const {label} = THEME_FIELD_HELP[field];
  return (
    <AdminHelpLabel
      id={`theme-${field}-label`}
      onClick={() => onExplain(field)}
      required={required}
    >
      {label}
    </AdminHelpLabel>
  );
}

async function responseJson(response: Response): Promise<any> {
  const data = await response.json().catch(() => ({})) as Record<string, any>;
  if (!response.ok) throw new Error(data.error ?? "下書きの操作に失敗しました。");
  return data;
}

export default function ThemeDraftEditorApp({
  draft: initial,
  themeEditorLinks,
}: Props) {
  const [draft, setDraft] = useState(initial);
  const savedManifest = useRef(initial.manifest);
  const [changed, setChanged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [helpField, setHelpField] = useState<ThemeFieldKey | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  useEffect(() => preventCloseWhenChanged(() => changed), [changed]);

  const updateManifest = (updates: ThemeManifestUpdates) => {
    setDraft({...draft, manifest: {...draft.manifest, ...updates} as ThemeManifestV1, ...("name" in updates ? {name: updates.name!} : {}), ...("version" in updates ? {version: updates.version!} : {})});
    setChanged(true);
  };
  const validateRequiredMetadata = () => {
    if (!draft.manifest.name.trim()) throw new Error("テーマ名は必須です。");
    if (!draft.manifest.version.trim()) throw new Error("テーマのバージョンは必須です。");
    if (
      (draft.manifest.description?.length ?? 0) >
        THEME_DESCRIPTION_MAX_LENGTH
    ) {
      throw new Error(
        `短い説明は ${THEME_DESCRIPTION_MAX_LENGTH} 文字以内で入力してください。`,
      );
    }
  };
  const save = async ({notify = true}: {notify?: boolean} = {}): Promise<ThemeDraft> => {
    validateRequiredMetadata();
    setBusy(true);
    try {
      const {draft: saved} = await responseJson(await fetch(ADMIN_URLS.ajaxThemeDraft(draft.id), {
        body: JSON.stringify({bundle: draft.bundle, manifest: draft.manifest}),
        headers: {"content-type": "application/json"},
        method: "PUT",
      }));
      savedManifest.current = saved.manifest;
      setDraft(saved);
      setChanged(false);
      setPreviewKey((value) => value + 1);
      if (notify) showToast("下書きを保存しました。", "success");
      return saved;
    } finally {
      setBusy(false);
    }
  };
  const run = async (operation: () => Promise<void>) => {
    try { await operation(); } catch (error) { showToast(error instanceof Error ? error.message : "下書きの操作に失敗しました。", "error"); }
  };
  const preview = () => run(async () => {
    if (changed) await save({notify: false});
    setPreviewOpen(true);
  });
  const install = () => run(async () => {
    validateRequiredMetadata();
    if (changed) await save();
    setBusy(true);
    try {
      const {theme} = await responseJson(await fetch(ADMIN_URLS.ajaxThemeDraft(draft.id), {
        body: JSON.stringify({action: "publish"}),
        headers: {"content-type": "application/json"},
        method: "POST",
      }));
      showToast(`${theme.packageId}@${theme.version} を非アクティブでインストールしました。`, "success");
      window.location.assign(ADMIN_URLS.themesSettings());
    } finally { setBusy(false); }
  });
  const discard = () => run(async () => {
    if (!window.confirm(
      `下書き「${draft.name}」（${draft.version}）を破棄しますか？この操作は取り消せません。`,
    )) return;
    await responseJson(await fetch(ADMIN_URLS.ajaxThemeDraft(draft.id), {method: "DELETE"}));
    setChanged(false);
    window.location.assign(ADMIN_URLS.themesSettings());
  });

  return <div className="grid min-w-0 gap-5">
    <section className="rounded-[14px] border bg-card p-5 shadow-xs">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <ThemeFieldLabel field="name" onExplain={setHelpField} required />
          <Input aria-labelledby="theme-name-label" id="theme-name" required value={draft.manifest.name} onChange={(event) => updateManifest({name: event.target.value})} />
        </div>
        <div>
          <ThemeFieldLabel field="version" onExplain={setHelpField} required />
          <Input aria-labelledby="theme-version-label" id="theme-version" required value={draft.manifest.version} onChange={(event) => updateManifest({version: event.target.value})} />
        </div>
      </div>
      <details className="mt-5 border-t pt-4">
        <summary className="cursor-pointer text-sm font-medium">テーマの詳細</summary>
        <p className="mt-2 text-sm text-muted-foreground">
          クレジット、パッケージの識別情報、互換性のメタデータはインストール済みバージョンに含まれます。
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <ThemeFieldLabel field="description" onExplain={setHelpField} />
            <Textarea
              aria-describedby="theme-description-help theme-description-count"
              aria-labelledby="theme-description-label"
              id="theme-description"
              maxLength={THEME_DESCRIPTION_MAX_LENGTH}
              onChange={(event) => updateManifest({description: event.target.value})}
              rows={3}
              value={draft.manifest.description ?? ""}
            />
            <div className="mt-1 flex items-start justify-between gap-3 text-xs text-muted-foreground">
              <p id="theme-description-help">
                テーマの用途と主な機能を説明してください。
              </p>
              <p className="shrink-0 tabular-nums" id="theme-description-count">
                {(draft.manifest.description ?? "").length}/{THEME_DESCRIPTION_MAX_LENGTH}
              </p>
            </div>
          </div>
          <div>
            <ThemeFieldLabel field="author" onExplain={setHelpField} />
            <Input aria-labelledby="theme-author-label" id="theme-author" value={draft.manifest.author} onChange={(event) => updateManifest({author: event.target.value})} />
          </div>
          <div>
            <ThemeFieldLabel field="license" onExplain={setHelpField} />
            <Input aria-labelledby="theme-license-label" id="theme-license" value={draft.manifest.license} onChange={(event) => updateManifest({license: event.target.value})} />
          </div>
          <div>
            <ThemeFieldLabel field="packageId" onExplain={setHelpField} />
            <Input aria-labelledby="theme-packageId-label" id="theme-package" readOnly value={draft.manifest.packageId} />
          </div>
          <div>
            <ThemeFieldLabel field="microfeed" onExplain={setHelpField} />
            <Input aria-labelledby="theme-microfeed-label" id="theme-compatibility" value={draft.manifest.microfeed} onChange={(event) => updateManifest({microfeed: event.target.value})} />
          </div>
        </div>
        {draft.manifest.formatVersion === 2 && (
          <div className="mt-5 border-t pt-4">
            <h3 className="text-sm font-semibold">検索結果のリンク先</h3>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">
              検索ポップアップと専用の検索ページの両方で、項目の検索結果をどこで開くかを選択します。選択したフィールドが空の場合、結果はローカルの項目ページを開きます。ページは引き続きこのサイトで開きます。
            </p>
            <AdminRadioGroup
              alignment="start"
              ariaLabel="項目の検索結果のリンク先"
              name="search-item-destination"
              value={draft.manifest.searchItemDestination ?? DEFAULT_THEME_SEARCH_ITEM_DESTINATION}
              onValueChange={(value) => updateManifest({
                searchItemDestination: value as ThemeSearchItemDestination,
              })}
              variant="cards"
              options={[
                {
                  description: <>
                    microfeed が生成したローカルのページを開きます。JSON Feed: <code>items[]._microfeed.web_url</code>。RSS: 項目 URL が空の場合のフォールバック <code>{"<item><link>"}</code>。
                  </>,
                  label: "microfeed の項目ページ",
                  value: "web",
                },
                {
                  description: <>
                    カスタムの項目 URL を開きます。JSON Feed: <code>items[].url</code>。RSS: <code>{"<item><link>"}</code>。
                  </>,
                  label: "項目 URL",
                  value: "url",
                },
                {
                  description: <>
                    項目のメディア添付ファイルを開きます。JSON Feed: <code>items[].attachments[0].url</code>。RSS: <code>{"<item><enclosure url=\"…\">"}</code>。
                  </>,
                  label: "メディア添付ファイル",
                  value: "attachment",
                },
              ]}
            />
          </div>
        )}
      </details>
    </section>
    <section className="min-w-0 rounded-[14px] border bg-card p-5 shadow-xs"><ThemeBundleEditor bundle={draft.bundle} links={themeEditorLinks} onChange={(bundle) => {setDraft({...draft, bundle, manifest: manifestWithTagTemplates(draft.manifest, bundle, savedManifest.current)}); setChanged(true);}} /></section>
    <div className="sticky bottom-4 mx-4 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border bg-card/95 p-4 shadow-lg backdrop-blur">
      <Button disabled={busy} variant="destructive" onClick={discard}>
        下書きを破棄
      </Button>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          disabled={busy || !changed}
          variant="outline"
          onClick={() => run(async () => {await save();})}
        >
          {busy ? "保存中…" : "下書きを保存"}
        </Button>
        <Button
          className="theme-preview-button"
          disabled={busy}
          onClick={preview}
          variant="outline"
        >
          プレビュー
        </Button>
        <Button disabled={busy} onClick={install}>
          {busy ? "インストール中…" : "インストール"}
        </Button>
      </div>
    </div>
    <ThemePreviewDialog
      description={draft.manifest.description}
      hasPreviewFixture={Boolean(draft.manifest.previewFixture)}
      label={`${draft.name} ${draft.version}`}
      onOpenChange={setPreviewOpen}
      open={previewOpen}
      previewUrl={ADMIN_URLS.ajaxThemeDraftPreview(draft.id)}
      revision={previewKey}
      supportsPagesAndSearch={draft.manifest.formatVersion === 2}
    />
    <AdminDialog
      onOpenChange={(open) => {if (!open) setHelpField(null);}}
      open={helpField !== null}
      title={helpField ? THEME_FIELD_HELP[helpField].label : "テーマの項目"}
    >
      {helpField && <div className="grid gap-4 py-2 text-sm leading-relaxed text-muted-foreground">
        <p>{THEME_FIELD_HELP[helpField].description}</p>
        {helpField === "microfeed" && <p>たとえば <code className="rounded bg-muted px-1 py-0.5">^1.0.0</code> は互換性のある 1.x リリースを受け入れます。</p>}
        <a className="font-medium text-primary hover:underline" href="https://docs.microfeed.org/dashboard/themes/" rel="noopener noreferrer" target="_blank">テーマガイドを読む</a>
      </div>}
    </AdminDialog>
  </div>;
}
