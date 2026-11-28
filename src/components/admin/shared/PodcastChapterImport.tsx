import {useEffect, useId, useRef, useState} from "react";
import {Button} from "@/components/ui/button";
import {DialogClose, DialogFooter} from "@/components/ui/dialog";
import {Field, FieldDescription, FieldError, FieldLabel} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {readPodcastChapterFile, type ChapterImport} from "@/client/PodcastChapterImport";
import {formatChapterTime, PODCAST_LIMITS, type PodcastChapter} from "@/shared/Podcast";
import AdminDialog from "./AdminDialog";

interface Props {
  existingCount: number;
  onImport: (chapters: PodcastChapter[]) => void;
  validate: (chapters: PodcastChapter[]) => string | undefined;
}

export default function PodcastChapterImport({existingCount, onImport, validate}: Props) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const readId = useRef(0);
  const [open, setOpen] = useState(false);
  const [reading, setReading] = useState(false);
  const [preview, setPreview] = useState<ChapterImport | null>(null);
  const [filename, setFilename] = useState("");
  const [error, setError] = useState<string>();
  useEffect(() => () => { readId.current++; }, []);
  const setDialogOpen = (next: boolean) => {
    readId.current++;
    setReading(false); setPreview(null); setFilename(""); setError(undefined); setOpen(next);
  };
  return <>
    <Button ref={trigger} type="button" variant="outline" onClick={() => setDialogOpen(true)}>章 JSON をアップロード</Button>
    <AdminDialog open={open} onOpenChange={setDialogOpen} finalFocus={trigger} title="章 JSON をアップロード">
      <form className="min-w-0 space-y-4" noValidate onSubmit={(event) => {
        event.preventDefault(); event.stopPropagation();
        if (reading || !preview) return;
        const message = validate(preview.chapters);
        if (message) { setError(message); return; }
        onImport(preview.chapters);
        setDialogOpen(false);
      }} onKeyDown={(event) => { if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault(); }}>
        <p className="text-sm text-muted-foreground">開始時刻、タイトル、画像、リンクをまとめてインポートします。後から各章を編集できます。</p>
        <Field data-invalid={Boolean(error)}>
          <FieldLabel htmlFor={`${id}-file`}>章 JSON ファイル</FieldLabel>
          <Input ref={fileInput} id={`${id}-file`} type="file" accept=".json,application/json,application/json+chapters"
            aria-invalid={Boolean(error)} aria-describedby={`${id}-help${error ? ` ${id}-error` : ""}`}
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              const currentRead = ++readId.current;
              setPreview(null); setFilename(file.name); setError(undefined); setReading(true);
              try {
                const imported = await readPodcastChapterFile(file);
                if (currentRead !== readId.current) return;
                const message = validate(imported.chapters);
                if (message) throw new Error(message);
                setPreview(imported);
              } catch (cause) {
                if (currentRead !== readId.current) return;
                setError(cause instanceof Error ? cause.message : "このファイルをインポートできませんでした。");
                fileInput.current?.focus();
              } finally { if (currentRead === readId.current) setReading(false); }
            }} />
          <FieldDescription id={`${id}-help`}>最大 {PODCAST_LIMITS.chapters} 章、1 MB まで。chapters 配列、または version “1.2.0” と chapters を持つオブジェクトを使用します。各項目には秒単位の数値 startTime と title が必要です。img と url は任意の HTTPS リンクです。</FieldDescription>
          <FieldError id={`${id}-error`}>{error}</FieldError>
        </Field>
        {reading && <p role="status" className="text-sm">章ファイルを読み込み中…</p>}
        {preview && <div className="min-w-0 space-y-3">
          <p role="status" className="break-words text-sm font-medium">{preview.chapters.length} 章を読み込みました: {filename}</p>
          <ol aria-label="章のインポート プレビュー" tabIndex={0}
            className="max-h-52 space-y-2 overflow-y-auto rounded-lg border p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {preview.chapters.map((chapter) => <li key={chapter.startTime} className="flex items-start gap-3">
              <span className="shrink-0 tabular-nums text-muted-foreground">{formatChapterTime(chapter.startTime)}</span>
              <span className="min-w-0 break-words">{chapter.title}</span>
            </li>)}
          </ol>
          {preview.omittedMetadata && <p className="text-sm text-muted-foreground">インポートされるのは章の項目のみです。このファイルのエピソード レベルのメタデータは含まれません。</p>}
          <p className="text-sm">{existingCount
            ? `既存の ${existingCount} 章をすべて置き換えます。`
            : "このアイテムに章を追加します。"} インポート後、アイテムは自動保存されます。</p>
        </div>}
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>キャンセル</DialogClose>
          <Button type="submit" disabled={reading || !preview || Boolean(error)}>{existingCount ? "章を置き換える" : "章をインポート"}</Button>
        </DialogFooter>
      </form>
    </AdminDialog>
  </>;
}
