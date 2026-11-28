import {useEffect, useId, useRef} from "react";
import {Button} from "@/components/ui/button";
import {Separator} from "@/components/ui/separator";
import {
  PODCAST_LIMITS, PODCAST_LICENSES, PODCAST_ROLES, formatChapterTime, parseChapterTime,
  podcastChapterSchema, podcastChaptersSchema, podcastFundingSchema, podcastLicenseSchema,
  podcastPersonSchema, podcastTranscriptSchema, podcastChaptersPath, channelPodcastSchema, itemPodcastSchema,
  type Podcast,
} from "@/shared/Podcast";
import AdminHelpLabel from "./AdminHelpLabel";
import AdminSelect from "./AdminSelect";
import PodcastEntryEditor from "./PodcastEntryEditor";
import PodcastChapterImport from "./PodcastChapterImport";
import {getPodcastHelpContent} from "./PodcastHelpContent";

interface Props {
  value?: Podcast | null;
  channel?: Podcast | null;
  itemId?: string;
  language?: string;
  publicBucketUrl: string;
  mediaStorageReady: boolean;
  error?: string;
  onChange: (podcast: Podcast) => void;
}

const lockOptions = [
  {value: "", label: "未指定"}, {value: "yes", label: "ロック — インポートを拒否"}, {value: "no", label: "ロック解除 — インポートを許可"},
];

export default function PodcastEditor({value, channel, itemId, language, publicBucketUrl, mediaStorageReady, error, onChange}: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const isItem = Boolean(itemId);
  const help = getPodcastHelpContent(isItem);
  const podcast = value ?? {};
  useEffect(() => { if (error) { const details = root.current?.closest("details"); if (details) details.open = true; } }, [error]);
  const update = (key: keyof Podcast, next: unknown) => onChange({...podcast, [key]: next});
  const validateList = (key: keyof Podcast) => (entries: unknown[]) => {
    const result = (isItem ? itemPodcastSchema : channelPodcastSchema).safeParse({...podcast, [key]: entries});
    return result.success ? undefined : result.error.issues[0]?.message;
  };
  const assets = {publicBucketUrl, mediaStorageReady};
  const heading = (key: keyof typeof help, description: string) => <div className="space-y-1">
    <h3 id={`${id}-${key}`}><AdminHelpLabel className="mb-0 text-base font-semibold" help={help[key]} /></h3>
    <p className="text-sm text-muted-foreground">{description}</p>
  </div>;
  return <div ref={root} className="mt-7 space-y-6">
    <Separator />
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {isItem && <>
      <section aria-labelledby={`${id}-transcripts`} className="space-y-3">
        {heading("transcripts", "VTT または SRT 形式の文字起こしを指定します。ファイルをアップロードするか、既存の URL を使用してください。")}
        <PodcastEntryEditor {...assets} name="文字起こし" entries={podcast.transcripts ?? []}
          initial={{url: "", type: "text/vtt"}} schema={podcastTranscriptSchema}
          max={PODCAST_LIMITS.transcripts} inheritedLanguage={language} validateList={validateList("transcripts")}
          summary={(entry) => <><p className="font-medium">{entry.type === "text/vtt" ? "VTT" : "SRT"}{entry.language ? ` · ${entry.language}` : ""}</p><p className="break-all text-muted-foreground">{entry.url}</p></>}
          onChange={(entries) => update("transcripts", entries)} fields={[
            {key: "url", label: "文字起こしの URL", type: "url", upload: "transcript", required: true, placeholder: "https://example.com/episode.vtt"},
            {key: "type", label: "文字起こしの形式", required: true, options: [{value: "text/vtt", label: "WebVTT (.vtt)"}, {value: "application/x-subrip", label: "SubRip (.srt)"}]},
            {key: "language", label: "文字起こしの言語", type: "language"},
          ]} />
      </section>
      <Separator />
      <section aria-labelledby={`${id}-chapters`} className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          {heading("chapters", "章を個別に追加するか、JSON ファイルをアップロードします。章は時刻順に保存されます。")}
          <PodcastChapterImport existingCount={podcast.chapters?.length ?? 0} validate={validateList("chapters")}
            onImport={(chapters) => update("chapters", chapters)} />
        </div>
        <PodcastEntryEditor {...assets} name="章" entries={podcast.chapters ?? []} initial={{startTime: 0, title: ""}}
          schema={podcastChapterSchema} max={PODCAST_LIMITS.chapters}
          toDraft={(entry) => ({...entry, startTime: formatChapterTime(entry.startTime)})}
          fromDraft={(entry) => ({...entry, startTime: parseChapterTime(String(entry.startTime ?? ""))})}
          prepareList={(entries) => [...entries].sort((a, b) => a.startTime - b.startTime)}
          validateList={(entries) => {
            const result = podcastChaptersSchema.safeParse(entries);
            return result.success ? validateList("chapters")(entries) : result.error.issues[0]?.message;
          }} onChange={(entries) => update("chapters", entries)}
          summary={(entry) => <><p className="font-medium">{formatChapterTime(entry.startTime)} · {entry.title}</p>{entry.url && <p className="break-all text-muted-foreground">{entry.url}</p>}</>}
          fields={[
            {key: "startTime", label: "開始時刻", required: true, placeholder: "00:00:00", hint: "HH:MM:SS、MM:SS、または秒数で指定します。小数秒も使用できます。"},
            {key: "title", label: "章のタイトル", required: true},
            {key: "img", label: "章の画像 URL", type: "url", upload: "image"},
            {key: "url", label: "章のリンク", type: "url"},
          ]} />
        {Boolean(podcast.chapters?.length) && <p className="break-all text-xs text-muted-foreground">
          保存して公開した後の章ファイル: {podcastChaptersPath(itemId!)}
        </p>}
      </section>
      <Separator />
    </>}
    <section aria-labelledby={`${id}-people`} className="space-y-3">
      {heading("people", isItem ? "このリストはチャンネルの出演者に代わって使用されます。司会者とゲストの両方を含めてください。空にすると継承されます。"
        : "レギュラーの司会者や協力者をクレジット表示します。エピソードごとに独自の出演者を指定できます。")}
      {isItem && !podcast.people?.length && Boolean(channel?.people?.length) && <div className="space-y-2">
        <p className="break-words text-sm text-muted-foreground">継承: {channel!.people!.map((person) => person.name).join(", ")}</p>
        <Button type="button" variant="outline" onClick={() => update("people", channel!.people!.map((person) => ({...person})))}>チャンネルの出演者をカスタマイズ</Button>
      </div>}
      <PodcastEntryEditor {...assets} name="出演者" entries={podcast.people ?? []} initial={{name: "", role: "host"}}
        schema={podcastPersonSchema} max={PODCAST_LIMITS.people} validateList={validateList("people")}
        fromDraft={(entry) => ({...entry, group: PODCAST_ROLES.find(({value}) => value === entry.role)?.group ?? entry.group})}
        summary={(entry) => <><p className="font-medium">{entry.name}</p><p className="text-muted-foreground">{PODCAST_ROLES.find(({value}) => value === entry.role)?.label || entry.role || "司会者"}</p>{entry.href && <p className="break-all text-muted-foreground">{entry.href}</p>}</>}
        onChange={(entries) => update("people", entries)} fields={[
          {key: "name", label: "名前", required: true},
          {key: "role", label: "役割", options: [...PODCAST_ROLES]},
          {key: "href", label: "プロフィール URL", type: "url"},
          {key: "img", label: "写真の URL", type: "url", upload: "image"},
        ]} />
    </section>
    {!isItem && <>
      <Separator />
      <section aria-labelledby={`${id}-funding`} className="space-y-3">
        {heading("funding", "リスナー向けの寄付やメンバーシップのリンクを追加します。")}
        <PodcastEntryEditor {...assets} name="支援リンク" entries={podcast.funding ?? []} initial={{label: "", url: ""}}
          schema={podcastFundingSchema} max={PODCAST_LIMITS.funding} validateList={validateList("funding")}
          summary={(entry) => <><p className="font-medium">{entry.label}</p><p className="break-all text-muted-foreground">{entry.url}</p></>}
          onChange={(entries) => update("funding", entries)} fields={[
            {key: "label", label: "リンクのラベル", required: true, placeholder: "番組を支援する"},
            {key: "url", label: "支援 URL", type: "url", required: true},
          ]} />
      </section>
    </>}
    <Separator />
    <section aria-labelledby={`${id}-license`} className="space-y-3">
      {heading("license", isItem ? `既定: ${channel?.license?.identifier || "チャンネルのライセンスは未設定"}。エピソードのライセンスを追加すると上書きされます。`
        : "音声または動画コンテンツのライセンスを宣言します。")}
      <PodcastEntryEditor {...assets} name="ライセンス" entries={podcast.license ? [podcast.license] : []}
        initial={{identifier: "arr"}} schema={podcastLicenseSchema} max={1}
        toDraft={(entry) => PODCAST_LICENSES.some(({value}) => value === entry.identifier.toLowerCase())
          ? {...entry, identifier: entry.identifier.toLowerCase()} : {...entry, customIdentifier: entry.identifier, identifier: "custom"}}
        fromDraft={({customIdentifier, ...entry}) => ({...entry, identifier: entry.identifier === "custom" ? customIdentifier : entry.identifier})}
        summary={(entry) => <><p className="font-medium">{PODCAST_LICENSES.find(({value}) => value === entry.identifier.toLowerCase())?.label || entry.identifier}</p>{entry.url && <p className="break-all text-muted-foreground">{entry.url}</p>}</>}
        onChange={(entries) => update("license", entries[0] ?? null)} fields={[
          {key: "identifier", label: "ライセンス", required: true, options: [...PODCAST_LICENSES, {value: "custom", label: "カスタム ライセンス"}]},
          {key: "customIdentifier", label: "カスタム ライセンス識別子", required: true, showWhen: (entry) => entry.identifier === "custom"},
          {key: "url", label: "ライセンス URL", type: "url", hint: "カスタム ライセンスでは必須です。ライセンス全文のリンクを指定してください。"},
        ]} />
    </section>
    {!isItem && <>
      <Separator />
      <section aria-labelledby={`${id}-locked`} className="space-y-3">
        {heading("locked", "ホスティング プラットフォームへの通知信号です。リスナーのアクセスを制限するものではありません。")}
        <div className="max-w-sm"><AdminSelect compact ariaLabel="フィード インポート ロック" options={lockOptions}
          value={lockOptions.find(({value}) => value === (podcast.locked == null ? "" : podcast.locked ? "yes" : "no"))}
          onChange={({value}) => update("locked", value ? value === "yes" : null)} /></div>
      </section>
    </>}
  </div>;
}
