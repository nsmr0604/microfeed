import {useState} from "react";

import AdminCodeEditor from "@/components/admin/shared/AdminCodeEditor";
import {Button} from "@/components/ui/button";
import {
  THEME_OPTIONAL_FILE_KEYS,
  type ThemeBundleV1,
  type ThemeFileKey,
} from "@/shared/themes/ThemeContract";
import {DEFAULT_WEB_TAGS_TEMPLATE} from "@/shared/themes/ThemeTags";

const FILE_LABELS: Record<ThemeFileKey, string> = {
  rssStylesheet: "RSS スタイルシート",
  webBodyEnd: "本文終了",
  webBodyStart: "本文開始",
  webFeed: "フィード",
  webHeader: "ヘッダー",
  webItem: "項目",
  webPage: "ページ",
  webSearch: "検索",
  webTag: "タグページ",
  webTags: "すべてのタグ",
};

export const THEME_EDITOR_FILE_KEYS: readonly ThemeFileKey[] = [
  "webFeed",
  "webItem",
  "webPage",
  "webSearch",
  "webTag",
  "webTags",
  "webHeader",
  "webBodyStart",
  "webBodyEnd",
  "rssStylesheet",
];

export interface ThemeEditorLinks {
  jsonFeedUrl: string;
  rssFeedUrl: string;
  webFeedUrl: string;
  webItemUrl?: string;
  webPageUrl?: string;
  webSearchUrl?: string;
  webTagsUrl?: string;
}

interface ThemeFileHelp {
  description: string;
  exampleLabel: string;
  exampleUrlKey: Exclude<keyof ThemeEditorLinks, "jsonFeedUrl">;
}

export const THEME_FILE_HELP: Record<ThemeFileKey, ThemeFileHelp> = {
  rssStylesheet: {
    description: "ブラウザが公開 RSS フィードの表示に使用する XSL スタイルシートを編集します。RSS データ自体は変更されません。",
    exampleLabel: "RSS フィードを開く",
    exampleUrlKey: "rssFeedUrl",
  },
  webBodyEnd: {
    description: "このテーマがレンダリングするすべての公開 HTML ページで、終了 body タグの直前に挿入されるマークアップを編集します。共有のマークアップやスクリプトに使用します。",
    exampleLabel: "公開ページを開く",
    exampleUrlKey: "webFeedUrl",
  },
  webBodyStart: {
    description: "このテーマがレンダリングするすべての公開 HTML ページで、開始 body タグの直後に挿入されるマークアップを編集します。共有のバナーやページ構造に使用します。",
    exampleLabel: "公開ページを開く",
    exampleUrlKey: "webFeedUrl",
  },
  webFeed: {
    description: "公開ホームページとフィードページ（チャンネル情報と公開済み項目の一覧を含む）を編集します。",
    exampleLabel: "ホームページを開く",
    exampleUrlKey: "webFeedUrl",
  },
  webHeader: {
    description: "このテーマがレンダリングするすべての公開 HTML ページの head 内マークアップを編集します。共有のスタイル、メタデータ、その他の head マークアップに使用します。",
    exampleLabel: "公開ページを開く",
    exampleUrlKey: "webFeedUrl",
  },
  webItem: {
    description: "記事、エピソード、動画、ドキュメントなどの公開済み項目の個別ページを編集します。",
    exampleLabel: "項目の例を開く",
    exampleUrlKey: "webItemUrl",
  },
  webPage: {
    description: "About や Contact などの独立したページ、および編集可能な not-found ページを編集します。このテンプレートには page 変数と navigation_pages 変数も渡されます。",
    exampleLabel: "ページの例を開く",
    exampleUrlKey: "webPageUrl",
  },
  webSearch: {
    description: "専用の公開検索結果ページを編集します。このテンプレートには search.query と search.results が渡されます。検索モーダルと入力補完の動作は microfeed が提供します。",
    exampleLabel: "検索ページを開く",
    exampleUrlKey: "webSearchUrl",
  },
  webTag: {
    description: "公開タグページを 1 つ編集します。_microfeed.tag に現在のタグ、割り当てられた公開済み項目が渡されます。このオプションのテンプレートがない場合は、テーマのフィードテンプレートが使用されます。",
    exampleLabel: "すべてのタグを見る",
    exampleUrlKey: "webTagsUrl",
  },
  webTags: {
    description: "すべてのタグページ（公開タグの一覧）を編集します。tags.items、tags.next_url、フィード利用可能フラグが渡されます。このオプションのテンプレートがない場合は、microfeed が既定のタグ一覧をレンダリングします。",
    exampleLabel: "すべてのタグを見る",
    exampleUrlKey: "webTagsUrl",
  },
};

interface Props {
  bundle: ThemeBundleV1;
  links: ThemeEditorLinks;
  onChange: (bundle: ThemeBundleV1) => void;
}

export default function ThemeBundleEditor({bundle, links, onChange}: Props) {
  const fileKeys = THEME_EDITOR_FILE_KEYS.filter((key) =>
    typeof bundle[key] === "string" || THEME_OPTIONAL_FILE_KEYS.some(optional => optional === key)
  );
  const hash = typeof window === "undefined" ? "" : window.location.hash.slice(1);
  const initial = fileKeys.includes(hash as ThemeFileKey)
    ? hash as ThemeFileKey
    : fileKeys[0] ?? "webFeed";
  const [file, setFile] = useState<ThemeFileKey>(initial);
  const help = THEME_FILE_HELP[file];
  const exampleUrl = links[help.exampleUrlKey];
  const optional = THEME_OPTIONAL_FILE_KEYS.some(key => key === file);
  const usingFallback = optional && bundle[file] === undefined;
  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-[12rem_minmax(0,1fr)] md:items-start">
      <nav
        aria-label="テーマファイル"
        className="flex max-w-full flex-nowrap gap-1 overflow-x-auto rounded-[14px] border bg-card p-2 shadow-xs md:flex-col md:overflow-visible"
      >
        {fileKeys.map((key) => (
          <Button
            aria-pressed={file === key}
            className="shrink-0 md:w-full md:justify-start"
            key={key}
            size="sm"
            type="button"
            variant={file === key ? "default" : "ghost"}
            onClick={() => {
              setFile(key);
              window.history.replaceState(null, "", `#${key}`);
            }}
          >
            {FILE_LABELS[key]}
          </Button>
        ))}
      </nav>
      <div className="min-w-0">
        <div className="mb-3 grid gap-1 text-xs leading-relaxed text-muted-foreground">
          <p>{help.description}</p>
          <p className="flex flex-wrap gap-x-2">
            <span>
              このテンプレートでは、このサイトの{" "}
              <a
                className="font-medium text-primary underline-offset-4 hover:underline"
                href={links.jsonFeedUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                公開 JSON Feed
              </a>{" "}
              のデータを{" "}
              <a
                className="font-medium text-primary underline-offset-4 hover:underline"
                href="https://mustache.github.io/"
                rel="noopener noreferrer"
                target="_blank"
              >
                Mustache
              </a>{" "}
              変数として使用できます。
            </span>
            {exampleUrl && (
              <a
                className="font-medium text-primary underline-offset-4 hover:underline"
                href={exampleUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                {help.exampleLabel}
              </a>
            )}
          </p>
        </div>
        {file === "webHeader" && bundle.webHeader.includes("microfeed-design-tokens") && (
          <p className="mb-3 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm text-muted-foreground">
            色の簡単な変更は <strong className="text-foreground">ウェブヘッダー</strong> の先頭にあります。明示的にラベル付けされたデザイントークンのブロック内の値のみを編集してください。
          </p>
        )}
        {optional && <div className="mb-3 flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">
            {usingFallback ? "フォールバックテンプレートを使用中です。" : "カスタムのオプションテンプレートを使用中です。"}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => {
            if (usingFallback) onChange({...bundle, [file]: file === "webTag" ? bundle.webFeed : DEFAULT_WEB_TAGS_TEMPLATE});
            else if (window.confirm("この下書きのカスタムテンプレートを削除してフォールバックを使用しますか？")) onChange({...bundle, [file]: undefined});
          }}>
            {usingFallback ? "カスタムテンプレートを作成" : "フォールバックテンプレートを使用"}
          </Button>
        </div>}
        {!usingFallback && <AdminCodeEditor
          ariaLabel={`${FILE_LABELS[file]} エディター`}
          code={bundle[file] ?? ""}
          language={file === "rssStylesheet" ? "xml" : "html"}
          minHeight="54vh"
          onChange={(event) => onChange({...bundle, [file]: event.target.value})}
          placeholder={file === "rssStylesheet"
            ? "xsl と css を含むコードをここに入力してください"
            : "html、javascript、css を含むコードをここに入力してください"}
        />}
      </div>
    </div>
  );
}
