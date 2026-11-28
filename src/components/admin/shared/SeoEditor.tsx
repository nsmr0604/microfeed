import React, {useEffect, useId, useRef, useState} from "react";
import {EllipsisVerticalIcon, Globe2Icon} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Field, FieldDescription, FieldLabel} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Separator} from "@/components/ui/separator";
import {Textarea} from "@/components/ui/textarea";
import AuthorEditor from "./AuthorEditor";
import AdminLanguageSelect from "./AdminLanguageSelect";
import AdminSelect from "./AdminSelect";
import AdminImageUploaderApp from "./AdminImageUploaderApp";
import AdminHelpLabel from "./AdminHelpLabel";
import {getSeoHelpContent, type SeoHelpField} from "./SeoHelpContent";
import {htmlToPlainText, urlJoinWithRelative} from "@/shared/StringUtils";
import {automaticItemSlug, itemUrl, normalizeItemSlug} from "@/shared/ItemUrls";
import {showToast} from "@/client/ToastUtils";
import {scrollExpandedAdminSectionIntoView} from "@/client/AdminSectionScroll";
import {canonicalItemLink, defaultSeoDescription} from "@/shared/Seo";
import {resolveEffectiveFavicon} from "@/shared/Favicon";
import type {Identity} from "@/shared/Seo";

interface Props {
  value: Record<string, any>;
  channel?: Record<string, any>;
  itemId?: string;
  feed: any;
  publicBucketUrl: string;
  mediaStorage: any;
  error?: string;
  onChange: (patch: Record<string, any>, replacedImage?: string) => void;
  onApplySlug?: (slug: string) => Promise<boolean>;
}

const TYPES = [
  {value: "", label: "未指定"},
  {value: "Person", label: "個人"},
  {value: "Organization", label: "組織"},
];

export default function SeoEditor({value, channel, itemId, feed, publicBucketUrl, mediaStorage, error, onChange, onApplySlug}: Props) {
  const id = useId();
  const details = useRef<HTMLDetailsElement>(null);
  const [slug, setSlug] = useState<string | undefined>();
  const [profiles, setProfiles] = useState<string | undefined>();
  const [applying, setApplying] = useState(false);
  const [slugError, setSlugError] = useState("");
  const [failedFaviconUrl, setFailedFaviconUrl] = useState<string>();
  const seo = value.seo ?? {};
  const isItem = Boolean(itemId);
  const help = getSeoHelpContent(isItem);
  useEffect(() => { if (error && details.current) details.current.open = true; }, [error]);
  const setSeo = (key: string, next: any) => onChange({seo: {...seo, [key]: next || null}});
  const currentSlug = value.publicPath?.slice(3, -1) ?? automaticItemSlug(value.title || "");
  const savedUrl = isItem ? itemUrl({...value, id: itemId,
    publicPath: value.publicPath || `/i/${currentSlug}/`}, window.location.origin) : `${window.location.origin}/`;
  const title = seo.title || value.title || "無題";
  const fallbackDescription = defaultSeoDescription(htmlToPlainText(value.description || ""));
  const description = seo.description || fallbackDescription;
  const previewUrl = (isItem && canonicalItemLink(value.link, savedUrl)) || savedUrl;
  const previewDomain = new URL(previewUrl).hostname.replace(/^www\./iu, "");
  const site = isItem ? channel ?? feed.channel : value;
  const siteName = site?.title || window.location.hostname;
  const favicon = resolveEffectiveFavicon(feed.settings?.webGlobalSettings?.favicon, site?.image);
  const faviconUrl = favicon?.url ? urlJoinWithRelative(publicBucketUrl, favicon.url, window.location.origin) : undefined;
  const image = seo.social_image?.url || value.image || channel?.seo?.social_image?.url || channel?.image;
  const imageUrl = image ? urlJoinWithRelative(publicBucketUrl, image, window.location.origin) : undefined;
  const imageSource = seo.social_image?.url ? "カスタムのソーシャル画像を使用しています。"
    : value.image ? (isItem ? "既定: このアイテムのカバー画像を使用しています。" : "既定: チャンネル画像を使用しています。")
    : channel?.seo?.social_image?.url ? "チャンネルのソーシャル画像を使用しています。"
    : channel?.image ? "既定: チャンネル画像を使用しています。"
    : "画像が設定されていません。ソーシャル プレビューはテキストのみで表示されます。";
  const authors: Identity[] = value.authorIdentities ?? [];
  const inheritedAuthors: Identity[] = channel?.authorIdentities ?? [];
  const field = (key: SeoHelpField, input: React.ReactNode, hint?: React.ReactNode) => (
    <Field className="min-w-0">
      <FieldLabel className="sr-only" htmlFor={`${id}-${key}`}>{help[key].linkName}</FieldLabel>
      <AdminHelpLabel className="mb-0" help={help[key]} />
      {input}
      {hint && <FieldDescription id={`${id}-${key}-hint`} className="text-xs">{hint}</FieldDescription>}
    </Field>
  );
  return <details ref={details} className="rounded-[14px] border bg-card p-5 text-card-foreground shadow-xs"
    onToggle={scrollExpandedAdminSectionIntoView}
    onInvalidCapture={() => { if (details.current) details.current.open = true; }}>
    <summary className="m-page-summary">SEO / GEO</summary>
    <div className="@container/seo mt-5 space-y-7">
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <p className="text-sm text-muted-foreground">このコンテンツが検索結果や共有時にどのように表示されるかを管理します。</p>
      <section aria-labelledby={`${id}-search-heading`} className="space-y-5">
        <div className="space-y-1">
          <h3 id={`${id}-search-heading`} className="text-base font-semibold">検索結果での表示</h3>
          <p className="text-sm text-muted-foreground">上書きを空欄にすると、タイトルと説明が使用されます。</p>
        </div>
        <div className="grid min-w-0 items-start gap-6 @[52rem]/seo:grid-cols-[minmax(0,1fr)_28rem]">
          <div className="min-w-0 space-y-5">
            {field("title", <Input id={`${id}-title`} value={seo.title ?? ""}
              aria-describedby={`${id}-title-hint`}
              placeholder={value.title || "無題"} onChange={(event) => setSeo("title", event.target.value)} />,
            `${Array.from(seo.title || value.title || "").length} 文字 · 目安は 60 文字`)}
            {field("description", <Textarea id={`${id}-description`} rows={3} value={seo.description ?? ""}
              aria-describedby={`${id}-description-hint`}
              placeholder={fallbackDescription} onChange={(event) => setSeo("description", event.target.value)} />,
            `${Array.from(description).length} 文字 · 目安は 160 文字`)}
            {isItem && <div className="space-y-5">
              <div className="space-y-3">
                {field("slug", <div className="flex flex-wrap gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="text-sm text-muted-foreground">/i/</span>
                    <Input id={`${id}-slug`} className="min-w-0 flex-1" value={slug ?? currentSlug}
                      aria-describedby={`${id}-slug-hint`}
                      onChange={(event) => { setSlug(event.target.value); setSlugError(""); }}
                      onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} />
                  </div>
                  <Button type="button" variant="outline" disabled={applying || slug === undefined || !onApplySlug}
                    onClick={async () => {
                      try {
                        const normalized = normalizeItemSlug(slug ?? currentSlug);
                        setApplying(true);
                        if (await onApplySlug?.(normalized)) { setSlug(undefined); setSlugError(""); }
                      } catch (cause) { setSlugError(cause instanceof Error ? cause.message : String(cause)); }
                      finally { setApplying(false); }
                    }}>{applying ? "適用中…" : "URL を適用"}</Button>
                </div>, "適用するとこのアドレスが保存されます。以前のリンクはリダイレクトされ、タイトルの編集では保存済みの URL は維持されます。")}
                {slugError && <p role="alert" className="text-sm text-destructive">{slugError}</p>}
                <div className="flex flex-wrap items-start gap-2">
                  <span className="min-w-0 flex-1 break-all text-xs leading-5 text-muted-foreground">{savedUrl}</span>
                  <Button type="button" variant="outline" size="sm" onClick={() => {
                    void navigator.clipboard.writeText(savedUrl).then(() => showToast("リンクをコピーしました。", "success"), () => showToast("コピーできませんでした。URL を選択してコピーしてください。", "error"));
                  }}>リンクをコピー</Button>
                </div>
              </div>
              <AdminLanguageSelect labelComponent={<AdminHelpLabel help={help.language} />} ariaLabel="アイテムの言語" value={value.language}
                inheritedLanguage={channel?.language || "en"} onChange={(language) => onChange({language: language || null})} />
            </div>}
          </div>
          <figure className="min-w-0 w-full max-w-md space-y-2">
            <figcaption className="text-sm font-medium text-muted-foreground">検索プレビュー</figcaption>
            <div className="space-y-2 rounded-lg border border-[#dadce0] bg-white p-4 font-[Arial,sans-serif] text-[#202124] dark:border-[#3c4043] dark:bg-[#202124] dark:text-[#dadce0]">
              <div className="mb-3 flex min-w-0 items-center gap-3">
                <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[#dadce0] bg-[#f1f3f4] dark:border-[#5f6368] dark:bg-[#303134]">
                  {faviconUrl && faviconUrl !== failedFaviconUrl
                    ? <img src={faviconUrl} alt="" className="size-[18px] rounded-full object-contain"
                      onError={() => setFailedFaviconUrl(faviconUrl)} />
                    : <Globe2Icon className="size-[18px] text-[#5f6368] dark:text-[#bdc1c6]" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm leading-[18px]">{siteName}</p>
                  <p className="truncate text-xs leading-4" title={previewUrl}>{previewUrl.replace(/\/$/u, "")}</p>
                </div>
                <EllipsisVerticalIcon aria-hidden="true" className="size-4 shrink-0 text-[#70757a] dark:text-[#9aa0a6]" />
              </div>
              <p className="line-clamp-2 break-words text-xl leading-[26px] font-normal text-[#1a0dab] dark:text-[#8ab4f8]">{title}</p>
              <p className="line-clamp-3 break-words text-sm leading-5 text-[#4d5156] dark:text-[#bdc1c6]">{description}</p>
            </div>
          </figure>
        </div>
      </section>
      <Separator />
      <section aria-labelledby={`${id}-social-heading`} className="space-y-5">
        <div className="space-y-1">
          <h3 id={`${id}-social-heading`} className="text-base font-semibold">ソーシャル共有</h3>
          <p className="text-sm text-muted-foreground">この{isItem ? "アイテム" : "チャンネル"}が共有されたときに表示される画像を選択します。</p>
        </div>
        <div className="grid min-w-0 items-start gap-6 @[52rem]/seo:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-5">
            <div className="space-y-2">
              <h4><AdminHelpLabel className="mb-0" help={help.image} /></h4>
              <AdminImageUploaderApp socialImage deferredRemoval mediaType={isItem ? "item-social" : "channel-social"}
                feed={feed} mediaStorage={mediaStorage} mediaStorageReady={mediaStorage?.ready !== false}
                publicBucketUrl={publicBucketUrl} currentImageUrl={seo.social_image?.url}
                imageSizeNotOkayFunc={(width: number, height: number) => width < 1200 || height < 630}
                imageSizeNotOkayMsgFunc={() => "この切り抜きは 1200 × 630 に拡大され、画像がぼやける可能性があります。元画像が大きいほど鮮明になります。"}
                onImageUploaded={(url: string, mime_type: string, previous: string) => onChange({seo: {...seo,
                  social_image: {url, mime_type, width: 1200, height: 630, alt: seo.social_image?.alt ?? ""},
                }}, previous)}
                onImageDeleted={() => onChange({seo: {...seo, social_image: null}}, seo.social_image?.url)} />
              <p className="text-xs text-muted-foreground">画像をアップロードすると 1200 × 630 に切り抜けます。</p>
              <p className="text-xs text-muted-foreground">{imageSource}</p>
            </div>
            {seo.social_image && field("alt", <Input id={`${id}-alt`} value={seo.social_image.alt ?? ""}
              onChange={(event) => setSeo("social_image", {...seo.social_image, alt: event.target.value})} />)}
          </div>
          <figure className="min-w-0 w-full max-w-80 space-y-2">
            <figcaption className="text-sm font-medium text-muted-foreground">ソーシャル プレビュー</figcaption>
            <div className="overflow-hidden rounded-lg border border-[#dadde1] bg-[#f0f2f5] font-[Arial,sans-serif] text-[#050505] dark:border-[#3e4042] dark:bg-[#3a3b3c] dark:text-[#e4e6eb]">
              {imageUrl && <img className="aspect-[1200/630] w-full object-cover" src={imageUrl} alt={seo.social_image?.alt || "ソーシャル プレビュー"} />}
              <div className="space-y-1 border-t border-black/5 px-3 py-3 dark:border-white/5">
                <p className="truncate text-xs leading-4 text-[#65676b] uppercase dark:text-[#b0b3b8]" title={previewUrl}>{previewDomain}</p>
                <p className="line-clamp-2 break-words text-base leading-5 font-semibold">{title}</p>
              </div>
            </div>
          </figure>
        </div>
      </section>
      <Separator />
      <section aria-labelledby={`${id}-identity-heading`} className="space-y-5">
        <div className="space-y-1">
          <h3 id={`${id}-identity-heading`} className="text-base font-semibold">識別情報と著者</h3>
          {!isItem && <p className="text-sm text-muted-foreground">発行元: {value.publisher || "上の項目で発行元を設定してください"}</p>}
        </div>
        {!isItem && <div className="space-y-5">
          <div className="grid items-start gap-5 @[40rem]/seo:grid-cols-2">
            {field("publisher-type", <AdminSelect compact id={`${id}-publisher-type`} ariaLabel="発行元の種類" value={TYPES.find((type) => type.value === (value.publisherIdentity?.type || ""))}
              options={TYPES} onChange={(option) => onChange({publisherIdentity: {...value.publisherIdentity, type: option.value || undefined}})} />)}
            {field("publisher-url", <Input id={`${id}-publisher-url`} type="url" value={value.publisherIdentity?.url ?? ""}
              onChange={(event) => onChange({publisherIdentity: {...value.publisherIdentity, url: event.target.value || null}})} />)}
          </div>
          {field("profiles", <Textarea id={`${id}-profiles`} rows={3} placeholder="https://..."
            aria-describedby={`${id}-profiles-hint`} value={profiles ?? (value.publisherIdentity?.same_as ?? []).join("\n")}
            onChange={(event) => { setProfiles(event.target.value); onChange({publisherIdentity: {...value.publisherIdentity, same_as: event.target.value.split("\n").map((line) => line.trim()).filter(Boolean)}}); }} />, "公式プロフィール URL を1行に1つ入力してください。")}
        </div>}
        <div className="space-y-3">
          <div className="space-y-1">
            <h4><AdminHelpLabel className="mb-0" help={help.authors} /></h4>
            <p className="text-sm text-muted-foreground">{isItem
              ? `設定されている場合は既定の著者に代わって使用されます。継承: ${inheritedAuthors.map((author) => author.name).join(", ") || "なし"}。`
              : "アイテムの任意のクレジット表記です。ポッドキャストの発行元は変更されません。"}</p>
          </div>
          <AuthorEditor authors={authors} onChange={(authorIdentities) => onChange({authorIdentities})} />
        </div>
      </section>
      <p className="text-xs text-muted-foreground">プレビューはおおよそのものです。プラットフォームによって表示が異なる場合があります。</p>
    </div>
  </details>;
}
