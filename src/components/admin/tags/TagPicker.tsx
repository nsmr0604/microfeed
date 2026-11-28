import {PlusIcon} from "lucide-react";
import {useEffect, useId, useRef, useState} from "react";

import {tagAdminUrl, tagRequest, type TagList} from "@/client/tags";
import {Button} from "@/components/ui/button";
import {
  Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips,
  ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxInputGroup,
  ComboboxItem, ComboboxList, ComboboxTrigger, ComboboxValue,
} from "@/components/ui/combobox";
import {Label} from "@/components/ui/label";
import {adminUrl, browserAdminPath} from "@/shared/AdminPath";
import {
  normalizeTagName, normalizedTagKey, TAG_NAME_MAX_LENGTH, tagNameError,
  type TagRecord,
} from "@/shared/Tags";

interface TagOption {
  id: string;
  name: string;
  create?: boolean;
}

interface Props {
  value: string[];
  selectedTags?: Pick<TagRecord, "id" | "name">[];
  onChange: (ids: string[]) => void;
}

export default function TagPicker({value, selectedTags = [], onChange}: Props) {
  const id = useId();
  const anchor = useRef<HTMLDivElement>(null);
  const loadController = useRef<AbortController | null>(null);
  const createController = useRef<AbortController | null>(null);
  const currentValue = useRef(value);
  const currentOnChange = useRef(onChange);
  currentValue.current = value;
  currentOnChange.current = onChange;
  const [tags, setTags] = useState<TagOption[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  async function load() {
    loadController.current?.abort();
    const controller = new AbortController();
    loadController.current = controller;
    setLoading(true);
    setLoaded(false);
    setLoadError("");
    try {
      const items: TagOption[] = [];
      let cursor: string | undefined;
      do {
        const page = await tagRequest<TagList>(
          `${tagAdminUrl()}?limit=100${cursor ? `&next_cursor=${encodeURIComponent(cursor)}` : ""}`,
          {signal: controller.signal},
        );
        if (controller.signal.aborted) return;
        items.push(...page.items.map(tag => ({id: tag.id, name: tag.name})));
        cursor = page.next_cursor;
      } while (cursor);
      setTags(items);
      setLoaded(true);
    } catch (cause) {
      if (!controller.signal.aborted) setLoadError(cause instanceof Error ? cause.message : "タグを読み込めませんでした。");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    return () => {
      loadController.current?.abort();
      createController.current?.abort();
    };
  }, []);

  const knownTags = new Map([...tags, ...selectedTags].map(tag => [tag.id, tag]));
  const selected: TagOption[] = [...new Set(value)].map(tagId => knownTags.get(tagId) ?? {
    id: tagId, name: loaded ? "利用できないタグ" : "タグを読み込み中…",
  });
  const name = normalizeTagName(query);
  const queryKey = normalizedTagKey(query);
  const nameError = query ? tagNameError(query) : undefined;
  const options: TagOption[] = [...knownTags.values()]
    .filter(tag => normalizedTagKey(tag.name).includes(queryKey));
  const canCreate = loaded && Boolean(name) && !nameError &&
    ![...knownTags.values()].some(tag => normalizedTagKey(tag.name) === queryKey);
  if (canCreate) options.push({id: `create:${queryKey}`, name, create: true});

  async function createTag(option: TagOption) {
    if (createController.current || !loaded || tagNameError(option.name)) return;
    const controller = new AbortController();
    createController.current = controller;
    setCreating(true);
    setCreateError("");
    try {
      const tag = await tagRequest<TagRecord>(tagAdminUrl(), {
        method: "POST", body: JSON.stringify({name: option.name}), signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setTags(current => [...current.filter(existing => existing.id !== tag.id), {id: tag.id, name: tag.name}]);
      currentOnChange.current([...new Set([...currentValue.current, tag.id])]);
      setQuery("");
    } catch (cause) {
      if (!controller.signal.aborted) setCreateError(cause instanceof Error ? cause.message : "タグを作成できませんでした。");
    } finally {
      if (!controller.signal.aborted) {
        createController.current = null;
        setCreating(false);
      }
    }
  }

  const error = nameError ?? createError ?? "";
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={id}>タグ</Label>
        <a className="text-xs text-muted-foreground underline underline-offset-4" href={adminUrl("tags", browserAdminPath())} target="_blank" rel="noopener noreferrer">タグを管理<span className="sr-only">（新しいタブで開きます）</span></a>
      </div>
      <Combobox<TagOption, true>
        autoHighlight filter={null} items={options} multiple open={open}
        inputValue={query} value={selected} readOnly={creating}
        itemToStringLabel={option => option.name}
        itemToStringValue={option => option.id}
        isItemEqualToValue={(option, chosen) => option.id === chosen.id}
        onInputValueChange={(text, details) => {
          if (details.reason === "input-change") {setQuery(text); setCreateError("");}
        }}
        onOpenChange={(nextOpen, details) => {
          if (details.reason === "item-press") {details.cancel(); return;}
          setOpen(nextOpen);
        }}
        onValueChange={chosen => {
          const newTag = chosen.find(option => option.create);
          if (newTag) {void createTag(newTag); return;}
          onChange([...new Set(chosen.map(option => option.id))]);
          setQuery(""); setCreateError("");
        }}
      >
        <ComboboxInputGroup ref={anchor} className="min-h-10 rounded-[10px] bg-background shadow-xs">
          <ComboboxChips aria-label="選択したタグ" className="min-h-9 gap-1">
            <ComboboxValue>
              {(chosen: TagOption[]) => <>
                {chosen.map(option => <ComboboxChip key={option.id} aria-label={option.name} aria-description="Backspace または Delete キーで削除できます" className="h-auto min-h-6 max-w-full gap-1 rounded-md text-sm font-normal whitespace-normal">
                  <span className="min-w-0 break-words [overflow-wrap:anywhere]">{option.name}</span>
                  <ComboboxChipRemove aria-label={`${option.name} を削除`} className="shrink-0" disabled={creating} type="button" />
                </ComboboxChip>)}
                <ComboboxInput
                  id={id} aria-label="タグを検索または作成" aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
                  aria-description={chosen.length ? "入力欄の先頭から左矢印キーを押すと、選択したタグにフォーカスできます" : undefined}
                  aria-invalid={Boolean(error)} placeholder={chosen.length ? "タグを追加…" : "タグを検索または作成…"}
                  readOnly={creating} className="h-8 px-1 py-1"
                />
              </>}
            </ComboboxValue>
          </ComboboxChips>
          <ComboboxTrigger aria-label="タグの選択肢を表示" disabled={creating} type="button" />
        </ComboboxInputGroup>
        <ComboboxContent anchor={anchor} aria-label="タグの選択肢" className="rounded-[10px] border">
          <div className="flex justify-between gap-2 border-b px-3 py-2 text-xs text-muted-foreground">
            <span>{creating ? "タグを作成中…" : loading ? "タグを読み込み中…" : "タグを選択または作成"}</span>
            {name && <span className="shrink-0">{Array.from(name).length}/{TAG_NAME_MAX_LENGTH}</span>}
          </div>
          <ComboboxEmpty className="px-3 py-3 text-left">{loading ? "タグを読み込み中…" : loadError ? "タグを読み込めませんでした。" : "一致するタグがありません。"}</ComboboxEmpty>
          <ComboboxList>
            {(option: TagOption) => <ComboboxItem key={option.id} value={option} disabled={creating} className="min-h-9 px-3">
              {option.create ? <><PlusIcon aria-hidden="true" className="size-4 shrink-0" /><span className="min-w-0 break-words [overflow-wrap:anywhere]">「{option.name}」を作成</span></> : <span className="min-w-0 rounded-sm bg-muted px-1.5 py-0.5 break-words [overflow-wrap:anywhere]">{option.name}</span>}
            </ComboboxItem>}
          </ComboboxList>
          {canCreate && <p className="border-t px-3 py-2 text-xs text-muted-foreground">新しいタグは、下書きのアイテムでも即座に公開されます。</p>}
        </ComboboxContent>
      </Combobox>
      <p className="text-xs text-muted-foreground" id={`${id}-hint`}>公開済みのアイテムのみがタグ ページとフィードに表示されます。</p>
      {creating && <p className="text-xs text-muted-foreground" role="status">タグを作成中…</p>}
      {error && <p className="text-sm text-destructive" id={`${id}-error`} role="alert">{error}</p>}
      {loadError && <div className="flex items-center gap-2 text-sm" role="alert"><span className="text-destructive">{loadError}</span><Button disabled={loading || creating} onClick={() => void load()} size="sm" type="button" variant="outline">再試行</Button></div>}
      {createError && <Button disabled={loading || creating} onClick={() => void load()} size="sm" type="button" variant="ghost" className="w-fit">タグを更新</Button>}
    </div>
  );
}
