import type {AdminHelpContent} from "@/components/admin/shared/AdminHelpLabel";
import {ITEM_STATUSES_DICT} from "@/shared/Constants";
import {ADMIN_URLS} from "@/shared/StringUtils";

export const ITEM_CONTROLS = {
  TITLE: 'item_title',
  IMAGE: 'item_image',
  MEDIA_FILE: 'item_media_file',
  PUB_DATE: 'item_pub_date',
  LINK: 'item_link',
  DESCRIPTION: 'item_description',
  GUID: 'item_guid',
  ITUNES_EXPLICIT: 'item_itunes_explicit',
  ITUNES_TITLE: 'item_itunes_title',
  ITUNES_EPISODE_TYPE: 'item_itunes_episode_type',
  ITUNES_SEASON: 'item_itunes_season',
  ITUNES_EPISODE: 'item_itunes_episode',
  ITUNES_BLOCK: 'item_itunes_block',
  STATUS: 'item_status',
} as const;

export const CONTROLS_TEXTS_DICT = {
  [ITEM_CONTROLS.TITLE]: {
    linkName: 'タイトル',
    modalTitle: 'アイテム / タイトル',
    text: "アイテムのタイトルです。ポッドキャスト エピソードのタイトル、ブログ投稿のタイトル、キュレーション記事の独自タイトルなどが含まれます。<br>" +
      "ポッドキャスト エピソードの場合、このタグにエピソード番号やシーズン番号を指定しないでください。" +
      "代わりに、適切なタグ（<itunes:episode>、<itunes:season>）で指定してください。" +
      "また、番組名をエピソード タイトル内で繰り返さないでください。",
    rss: '<channel><item><title>Title Here</title></item></channel>',
    json: '{ "items": [{"title": "Title Here"}] }',
  },
  [ITEM_CONTROLS.IMAGE]: {
    linkName: 'アイテム画像',
    modalTitle: 'アイテム / 画像',
    text: "このアイテム専用の正方形の画像です。" +
      "ポッドキャスト エピソードの場合、画像サイズは最小 1400 x 1400 ピクセル、最大 3000 x 3000 ピクセルである必要があります。" +
      "形式は JPEG または PNG、72 dpi、適切な拡張子（.jpg、.png）、RGB カラー スペースである必要があります。これらは Apple Podcasts の要件です。",
    rss: '<channel><item><itunes:image href="https://cdn-site.com/img.jpg" /></item></channel>',
    json: '{ "items": [{"image": "https://cdn-site.com/img.jpg"}] }',
  },
  [ITEM_CONTROLS.MEDIA_FILE]: {
    linkName: 'メディア ファイル',
    modalTitle: 'アイテム / メディア ファイル',
    text: "アイテムにはメインのメディア ファイルを設定できます。たとえばポッドキャスト エピソードの場合は音声ファイル、" +
      "セルフホストのフォトアルバムの場合は高解像度の画像、" +
      "コンテンツ キュレーション サイトの場合は外部 URL（例: New York Times の記事 URL）がメディア ファイルになります。<br>" +
      "メディア ファイルのダウンロード統計を追跡するには、サードパーティのトラッキング URL を追加できます。" +
      `(e.g., <a href='https://op3.dev/'>OP3</a>, <a href='http://analytics.podtrac.com/'>Podtrac</a>...) at <a href='${ADMIN_URLS.settings()}'>設定 / トラッキング URL</a> で追加します。`,
    rss: '<channel><item><enclosure url="https://cdn-site.com/audio.mp3" type="audio/mpeg" length="277000"/><itunes:duration>00:21:02</itunes:duration></item></channel>',
    json: '{ "items": [{"attachments": [{"url": "https://cdn-site.com/audio.mp3", "mime_type": "audio/mpeg", "size_in_bytes": 277000, "duration_in_seconds": 1262 }], "_microfeed": {"duration_hhmmss": "00:21:02"}}] }',
  },

  [ITEM_CONTROLS.PUB_DATE]: {
    linkName: '公開日',
    modalTitle: 'アイテム / 公開日',
    text: "アイテムが公開された日時です。",
    rss: '<channel><item><pubDate>Wed, 30 Nov 2022 04:31:48 GMT</pubDate></item></channel>',
    json: '{ "items": [{"date_published": "2022-11-30T04:31:31.867Z", "_microfeed": {"date_published_ms": 1669782691867, "date_published_short": "Tue Nov 29 2022"}}] }',
  },
  [ITEM_CONTROLS.LINK]: {
    linkName: 'リンク',
    modalTitle: 'アイテム / リンク',
    text: "リンクは RSS と JSON Feed におけるアイテムのアドレスです。ページの正規 URL も設定します: " +
      "検索エンジンにこのコンテンツの推奨アドレスとして提案するものです。<br><br>" +
      "空欄にすると microfeed 上のこのアイテムのページが使用されます。他のウェブサイトから同じ記事を再公開する場合、" +
      "ここに元記事の HTTP または HTTPS URL を入力します。フィード リーダーはそのアドレスを開き、ページの検索・ソーシャル メタデータもそれを指します。<br><br>" +
      "ローカルのアイテム ページは引き続きアクセス可能です。リンクを変更しても訪問者はリダイレクトされず、アドレスも変更されません。" +
      "ローカル アドレスを変更するには、SEO / GEO のアイテム URL を使用してください。リンクが他の場所を指しているアイテムは、生成されるサイトマップから除外されます。<br><br>" +
      "このフィールドは関連ページや出典の引用ではなく、このコンテンツの推奨バージョンに使用してください。" +
      "検索エンジンが別の正規 URL を選択する場合があります。URL のフラグメントは正規メタデータから除外されます。",
    rss: '<channel><item><link>https://example.com/page1.html</link></item></channel>',
    json: '{ "items": [{"url": "https://example.com/page1.html"}] }',
  },
  [ITEM_CONTROLS.DESCRIPTION]: {
    linkName: '説明',
    modalTitle: 'アイテム / 説明',
    text: "アイテムの説明です。<br>" +
      "ポッドキャスト エピソードの場合、説明は 4000 文字以内にすることをおすすめします。" +
      "そうしないと、Apple Podcasts や他のポッドキャスト アプリ／ウェブサイトでテキストが切り詰められる場合があります。<br>" +
      "ブログ投稿の場合は、好きなだけ文章を書けます :)",
    rss: '<channel><item><description><![CDATA[<p>some text here<br></p>]]></description></item></channel>',
    json: '{ "items": [{"content_html": "<p>some text here<br></p>", "content_text": "some text here"}] }',
  },
  [ITEM_CONTROLS.GUID]: {
    linkName: '<guid>',
    modalTitle: 'アイテム / 説明',
    text: "アイテムの GUID です。既定ではこのアイテムの id が使用されますが、用途に合わせて設定できます。<br>" +
      "各エピソードに一意の GUID を割り当て、設定後はタイトルやエンクロージャ URL などのメタデータが変更されても GUID を変更しないことが非常に重要です。<br>" +
      "これらのガイドラインに従わない場合、リスナーに重複したエピソードが表示されたり、Analytics のデータが不正確になったり、Apple Podcasts や他のポッドキャスト アプリ／ウェブサイトでの一覧表示やチャート順位に問題が生じる可能性があります。",
    rss: '<channel><item><guid>z9H7LSkykS1</guid></item></channel>',
    json: '{ "items": [{"_microfeed": {"guid": "z9H7LSkykS1"}}] }',
  },
  [ITEM_CONTROLS.ITUNES_EXPLICIT]: {
    linkName: '<itunes:explicit>',
    modalTitle: 'アイテム / <itunes:explicit>',
    text: "エピソードの保護者向け注意情報です。<br>" +
      "yes を指定すると、露骨な内容を含むことを示し、Apple Podcasts はエピソードに Explicit の注意アイコンを表示します。露骨な内容を含むエピソードは、一部の Apple Podcasts の地域では利用できません。<br>" +
      "no を指定すると、露骨な言葉や成人向け内容を含まないことを示し、Apple Podcasts は Clean の注意アイコンを表示します。",
    rss: '<channel><item><itunes:explicit>false</itunes:explicit></item></channel>',
    json: '{ "items": [{"_microfeed": {"itunes:explicit": true}}] }',
  },
  [ITEM_CONTROLS.ITUNES_TITLE]: {
    linkName: '<itunes:title>',
    modalTitle: 'アイテム / <itunes:title>',
    text: "Apple Podcasts 専用のエピソード タイトルです。" +
      "itunes:title は、Apple Podcasts で表示するエピソード名を簡潔に示した文字列です。<br>" +
      "このタグにエピソード番号やシーズン番号を指定しないでください。代わりに適切なタグ（itunes:episode、itunes:season）で指定してください。また、番組名をエピソード タイトル内で繰り返さないでください。<br>" +
      "エピソード番号とシーズン番号をタイトルから分離すると、Apple がすべての番組のコンテンツを容易にインデックス化し、順序付けできます。",
    rss: '<channel><item><itunes:title>Title Here</itunes:title></item></channel>',
    json: '{ "items": [{"_microfeed": {"itunes:title": "Title Here"}}] }',
  },
  [ITEM_CONTROLS.ITUNES_EPISODE_TYPE]: {
    linkName: '<itunes:episodeType>',
    modalTitle: 'アイテム / <itunes:episodeType>',
    text: "Apple Podcasts におけるエピソードの種類です。<br>" +
      "エピソードがトレーラーやボーナス コンテンツの場合は、このタグを使用します。<br>" +
      "episodeType の値は次のいずれかです:<br>" +
      "<b>full</b>（既定）。番組の完全なコンテンツを提出する場合は full を指定します。<br>" +
      "<b>trailer</b>. 現在の番組の予告となる短いプロモーション コンテンツを提出する場合は trailer を指定します。<br>" +
      "<b>bonus</b>. 番組の追加コンテンツ（メイキング情報やキャストへのインタビューなど）や、他の番組の相互プロモーション コンテンツを提出する場合は bonus を指定します。",
    rss: '<channel><item><itunes:episodeType>full</itunes:episodeType></item></channel>',
    json: '{ "items": [{"_microfeed": {"itunes:episodeType": "full"}}] }',
  },
  [ITEM_CONTROLS.ITUNES_SEASON]: {
    linkName: '<itunes:season>',
    modalTitle: 'アイテム / <itunes:season>',
    text: "Apple Podcasts におけるエピソードのシーズン番号です。<br>" +
      "エピソードがシーズンに属する場合はこのタグを使用します。<br>" +
      "season はシーズン番号を表す 0 以外の整数（1、2、3 など）です。<br>" +
      "単一シーズンの番組でもシーズン機能を使用できます。RSS フィードにシーズンが1つだけ存在する場合、Apple Podcasts はシーズン番号を表示しません。2つ目のシーズンを RSS フィードに追加すると、シーズン番号が表示されます。",
    rss: '<channel><item><itunes:season>2</itunes:season></item></channel>',
    json: '{ "items": [{"_microfeed": {"itunes:season": 2}}] }',
  },
  [ITEM_CONTROLS.ITUNES_EPISODE]: {
    linkName: '<itunes:episode>',
    modalTitle: 'アイテム / <itunes:episode>',
    text: "Apple Podcasts におけるエピソード番号です。<br>" +
      "すべてのエピソードに番号があり、その番号順に並べたい場合は、各エピソードでこのタグを使用します。<br>" +
      "エピソード番号は itunes:type が episodic の番組では任意ですが、serial の番組では必須です。<br>" +
      "episode はエピソード番号を表す 0 以外の整数（1、2、3 など）です。<br>" +
      "Apple Podcasts の有料購読者に提供しているエピソードの無料版を RSS フィードで配信する場合は、番組ページに重複したエピソードが表示されないよう、エピソード番号を同じにしてください。サブスクリプション向けの番組設定の詳細については、公式ドキュメントを参照してください。",
    rss: '<channel><item><itunes:episode>3</itunes:episode></item></channel>',
    json: '{ "items": [{"_microfeed": {"itunes:episode": 3}}] }',
  },
  [ITEM_CONTROLS.ITUNES_BLOCK]: {
    linkName: '<itunes:block>',
    modalTitle: 'アイテム / <itunes:block>',
    text: "Apple Podcasts におけるエピソードの表示／非表示の状態です。<br>" +
      "エピソードを Apple のディレクトリから削除したい場合は 'yes' を選択してください。<br>" +
      "itunes:block タグに 'yes' を指定すると、そのエピソードは Apple Podcasts に表示されません。<br>" +
      "たとえば、特定のエピソードの内容が原因で番組全体が Apple Podcasts から削除される可能性がある場合、そのエピソードをブロックするとよいでしょう。<br>" +
      "'yes' 以外の値を指定しても効果はありません。",
    rss: '<channel><item><itunes:block>Yes</itunes:block></item></channel>',
    json: '{ "items": [{"_microfeed": {"itunes:block": true}}] }',
  },
  [ITEM_CONTROLS.STATUS]: {
    linkName: 'アイテムのステータス',
    modalTitle: 'アイテム / ステータス',
    text: "アイテムのステータスは、公開済み、限定公開、未公開のいずれかです。<ul class='list-decimal list-inside'>" +
      `${Object.keys(ITEM_STATUSES_DICT).map((k: any) => (
        `<li>${(ITEM_STATUSES_DICT[k] as any).name}: ${(ITEM_STATUSES_DICT[k] as any).description}</li>`)).join('')}` +
      "</ul>",
  },
} satisfies Record<
  typeof ITEM_CONTROLS[keyof typeof ITEM_CONTROLS],
  AdminHelpContent
>;
