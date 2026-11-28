import AdminDialog from "@/components/admin/shared/AdminDialog";
import {Button} from "@/components/ui/button";
import {DialogClose, DialogFooter} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import type {
  RichEditorMediaSettings,
  RichEditorMediaType,
} from "@/client/RichEditorMedia";

interface Props {
  errors: Partial<Record<"height" | "width", string>>;
  mediaType: RichEditorMediaType;
  onChange: (settings: RichEditorMediaSettings) => void;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
  open: boolean;
  settings: RichEditorMediaSettings;
}

export default function RichEditorMediaSettingsDialog({
  errors,
  mediaType,
  onChange,
  onOpenChange,
  onSave,
  open,
  settings,
}: Props) {
  const update = (
    field: keyof RichEditorMediaSettings,
    value: string,
  ) => onChange({...settings, [field]: value});
  const mediaTypeLabel = mediaType === "video" ? "動画" : "画像";

  return (
    <AdminDialog
      onOpenChange={onOpenChange}
      open={open}
      title={`${mediaTypeLabel}を編集`}
    >
      <div className="space-y-5">
        <p className="text-sm text-muted-foreground">
          この{mediaTypeLabel}の表示方法を制御します。値を空にすると自然なサイズを使用します。
        </p>
        <FieldGroup className="gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={Boolean(errors.width)}>
              <FieldLabel htmlFor="rich-editor-media-width">幅</FieldLabel>
              <Input
                aria-invalid={Boolean(errors.width)}
                id="rich-editor-media-width"
                onChange={(event) => update("width", event.target.value)}
                placeholder="例: 100% または 640px"
                value={settings.width}
              />
              <FieldDescription>
                100%、640px、auto などの CSS サイズ。
              </FieldDescription>
              <FieldError>{errors.width}</FieldError>
            </Field>
            <Field data-invalid={Boolean(errors.height)}>
              <FieldLabel htmlFor="rich-editor-media-height">高さ</FieldLabel>
              <Input
                aria-invalid={Boolean(errors.height)}
                id="rich-editor-media-height"
                onChange={(event) => update("height", event.target.value)}
                placeholder="例: auto または 360px"
                value={settings.height}
              />
              <FieldDescription>
                {mediaType === "video"
                  ? "auto にするとアップロードされた動画の元のアスペクト比を保持します。古い埋め込みはレスポンシブな 16:9 フレームを使用します。"
                  : "画像のアスペクト比を保持するには auto を使用してください。"}
              </FieldDescription>
              <FieldError>{errors.height}</FieldError>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {mediaType === "image" && (
              <Field>
                <FieldLabel htmlFor="rich-editor-media-alt">代替テキスト</FieldLabel>
                <Input
                  id="rich-editor-media-alt"
                  onChange={(event) => update("alt", event.target.value)}
                  placeholder="画像を説明してください"
                  value={settings.alt}
                />
                <FieldDescription>
                  スクリーンリーダーを使用する方の役に立ちます。
                </FieldDescription>
              </Field>
            )}
            <Field>
              <FieldLabel htmlFor="rich-editor-media-title">タイトル</FieldLabel>
              <Input
                id="rich-editor-media-title"
                onChange={(event) => update("title", event.target.value)}
                placeholder="任意のタイトル"
                value={settings.title}
              />
              {mediaType === "video" && (
                <FieldDescription>
                  スクリーンリーダー向けに埋め込み動画を説明します。
                </FieldDescription>
              )}
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="rich-editor-media-style">
              追加のインラインスタイル
            </FieldLabel>
            <Textarea
              id="rich-editor-media-style"
              onChange={(event) => update("style", event.target.value)}
              placeholder={mediaType === "video"
                ? "例: aspect-ratio: 9 / 16; border-radius: 12px;"
                : "例: border-radius: 12px; object-fit: cover;"}
              rows={3}
              value={settings.style}
            />
            <FieldDescription>
              任意の CSS 宣言です。幅と高さは上のフィールドで設定してください。ビジュアルエディターのリサイズ操作と同期できます。
            </FieldDescription>
          </Field>
        </FieldGroup>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>
            キャンセル
          </DialogClose>
          <Button onClick={onSave} type="button">適用</Button>
        </DialogFooter>
      </div>
    </AdminDialog>
  );
}
