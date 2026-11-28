import type {AdminHelpContent} from "@/components/admin/shared/AdminHelpLabel";

export const SETTINGS_CONTROLS = {
  SUBSCRIBE_METHODS: 'subscribe_methods',
  ITEMS_SORT_ORDER: 'items_sort_order',
} as const;

export const CONTROLS_TEXTS_DICT = {
  [SETTINGS_CONTROLS.SUBSCRIBE_METHODS]: {
    linkName: '購読方法',
    modalTitle: '購読方法',
    text: "リスナーはどのような方法であなたのフィードを購読できますか？例: JSON、RSS、Apple Podcasts、Spotify...",
    rss: null,
    json: '{ "_microfeed": { "subscribe_methods": [{"name": "RSS", "type": "rss", "url": "https://www.microfeed.org/rss/"}] } }',
  },
  [SETTINGS_CONTROLS.ITEMS_SORT_ORDER]: {
    linkName: '並び替え基準',
    modalTitle: 'アイテムの並び替え',
    text: "フィードの並び順に使用するアイテムのタイムスタンプを選択します。",
    rss: null,
    json: '{ "_microfeed": { "items_sort": "published_at", "items_order": "desc" } }',
  },
} satisfies Record<
  typeof SETTINGS_CONTROLS[keyof typeof SETTINGS_CONTROLS],
  AdminHelpContent
>;
