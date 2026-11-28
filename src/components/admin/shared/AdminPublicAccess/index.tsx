import {useId} from "react";
import {BracesIcon, GlobeIcon, RssIcon} from "lucide-react";

import type {AdminPublicLinks} from "@/components/admin/admin-shell-types";
import {cn} from "@/lib/utils";
import {ADMIN_URLS} from "@/shared/StringUtils";
import AdminCopyableUrl from "../AdminCopyableUrl";

interface Props {
  className?: string;
  links: AdminPublicLinks;
}

export function publicAccessItems(links: AdminPublicLinks) {
  return [
    {
      icon: GlobeIcon,
      label: "ウェブフィード",
      url: links.website,
      summary: "このウェブリンクを SNS やメールで読者に共有できます。",
      details: (<div className="grid grid-cols-1 gap-4 py-2">
        <div>
          スタイルのカスタマイズと共有ウェブサイトコードの追加は <a href={ADMIN_URLS.settings()}>設定 / ウェブサイトの外観とコード</a> で行えます。
        </div>
        <div>
          ウェブサイト全体の無効化は <a href={ADMIN_URLS.settings()}>設定 / アクセス制御</a> で行えます。
        </div>
      </div>),
    },
    {
      icon: RssIcon,
      label: "RSS フィード",
      url: links.rss,
      summary: "この RSS リンクをポッドキャストアプリやウェブサイトに登録してください。",
      details: (<div className="grid grid-cols-1 gap-4 py-2">
        <div>
          この RSS フィードのスキーマは <a href="https://help.apple.com/itc/podcasts_connect/#/itcb54353390">Apple Podcasts の RSS 仕様</a> に準拠しています。
        </div>
        <div>
          RSS フィードの無効化は <a href={ADMIN_URLS.settings()}>設定 / 登録方法</a> で行えます。
        </div>
      </div>),
    },
    {
      icon: BracesIcon,
      label: "JSON フィード",
      url: links.json,
      summary: "コードを書いて構造化データを取得し、自動化を設定できます。",
      details: (<div className="grid grid-cols-1 gap-4 py-2">
        <div>
          この JSON フィードのスキーマは <a href="https://www.jsonfeed.org/">
          jsonfeed.org</a> の仕様に準拠しています。生成されたスキーマと例は <a href={ADMIN_URLS.apiExplorer()}>
          API エクスプローラー</a> で確認できます。
        </div>
        <div>
          JSON フィードの無効化は <a href={ADMIN_URLS.settings()}>設定 / 登録方法</a> で行えます。
        </div>
      </div>),
    },
  ];
}

export default function AdminPublicAccess({className, links}: Props) {
  const titleId = useId();
  const items = publicAccessItems(links);

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "rounded-[14px] border bg-card p-5 text-card-foreground shadow-xs",
        className,
      )}
    >
      <h2 className="mb-4 text-lg font-semibold tracking-tight" id={titleId}>
        公開アクセス
      </h2>
      <div className="mt-8 grid grid-cols-1 gap-8">
        {items.map(({details, icon: Icon, label, summary, url}) => (
          <div
            className="grid grid-cols-1 gap-3 sm:grid-cols-12"
            key={label}
          >
            <div className="flex items-center gap-2 font-medium sm:col-span-2 sm:self-start sm:py-2">
              <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
              <span>{label}</span>
            </div>
            <div className="min-w-0 sm:col-span-10">
              <AdminCopyableUrl label={label} url={url} />
              <div className="mt-2 text-sm text-muted-foreground">
                <details>
                  <summary className="cursor-pointer hover:opacity-50">
                    {summary}
                  </summary>
                  <div className="mt-4 rounded-[10px] bg-muted/70 px-3 py-2">
                    {details}
                  </div>
                </details>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
