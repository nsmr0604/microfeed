import type {AdminHelpContent} from "@/components/admin/shared/AdminHelpLabel";
import {getBuiltInTemplateVariables} from "@/shared/TemplateVariables";

const {current_year: currentYear} = getBuiltInTemplateVariables();

export const CHANNEL_CONTROLS = {
  TITLE: 'channel_title',
  IMAGE: 'channel_image',
  PUBLISHER: 'channel_publisher',
  WEBSITE: 'channel_website',
  CATEGORIES: 'channel_categories',
  LANGUAGE: 'channel_language',
  DESCRIPTION: 'channel_description',
  ITUNES_TYPE: 'channel_itunes_type',
  ITUNES_EMAIL: 'channel_itunes_email',
  COPYRIGHT: 'channel_copyright',
  ITUNES_TITLE: 'channel_itunes_title',
  ITUNES_EXPLICIT: 'channel_itunes_explicit',
  ITUNES_BLOCK: 'channel_itunes_block',
  ITUNES_NEW_RSS_URL: 'channel_itunes_new_rss_url',
  ITUNES_COMPLETE: 'channel_itunes_complete',
} as const;

export const CONTROLS_TEXTS_DICT = {
  [CHANNEL_CONTROLS.TITLE]: {
    linkName: 'タイトル',
    modalTitle: 'チャンネル / タイトル',
    text: "チャンネルの名前です。<br>" +
      "このチャンネルがポッドキャストの場合は、ポッドキャスト名になります（例: The Joe Rogan Experience、The Daily など）。<br>" +
      "ブログの場合は、ブログサイトの名前になります（例: TechCrunch、Daring Fireball など）。",
    rss: '<channel><title>Title Here</title></channel>',
    json: '{ "title": "Title Here" }',
  },
  [CHANNEL_CONTROLS.IMAGE]: {
    linkName: 'チャンネル画像',
    modalTitle: 'チャンネル / 画像',
    text: "チャンネルの画像です。<br>" +
      "ポッドキャストの場合、画像は最小 1400 x 1400 ピクセル、最大 3000 x 3000 ピクセルで、JPEG または PNG 形式、72 dpi、適切な拡張子（.jpg、.png）を持ち、RGB カラースペースである必要があります。これは Apple Podcasts の要件です。",
    rss: '<channel><itunes:image href="https://cdn-site.com/img.jpg" /><image><url>https://cdn-site.com/img.jpg</url></image></channel>',
    json: '{ "icon": "https://cdn-site.com/img.jpg" }',
  },
  [CHANNEL_CONTROLS.PUBLISHER]: {
    linkName: '発行者',
    modalTitle: 'チャンネル / 発行者',
    text: "チャンネルの著者 / 発行者です。<br>" +
      "このチャンネルがポッドキャストの場合は、発行者の名前になります（例: Gimlet Media、New York Times、Joe Rogan など）。",
    rss: '<channel><itunes:author>Publisher Here</itunes:author></channel>',
    json: '{ "authors": [{"name": "Publisher Here"}] }',
  },
  [CHANNEL_CONTROLS.WEBSITE]: {
    linkName: 'ウェブサイト',
    modalTitle: 'チャンネル / ウェブサイト',
    text: "チャンネルのウェブサイトです。デフォルトではこのウェブサイトの URL が使用されます。" +
      "ただし、用途に合わせて設定できます。例: 大学のウェブサイト上のホームページなど。",
    rss: '<channel><link>Website Here</link></channel>',
    json: '{ "home_page_url": "Website Here" }',
  },
  [CHANNEL_CONTROLS.CATEGORIES]: {
    linkName: 'カテゴリ',
    modalTitle: 'チャンネル / カテゴリ',
    text: "チャンネルのカテゴリです。使用できるカテゴリはすべて <a href='https://podcasters.apple.com/support/1691-apple-podcasts-categories'>Apple Podcasts</a> のものです。<br>" +
      "ポッドキャストの場合、複数のカテゴリを指定できますが、Apple Podcasts が認識するのは最初のカテゴリとサブカテゴリだけです。",
    rss: '<channel><itunes:category text="Arts" /></channel>',
    json: '{ "_microfeed": {"categories": [{"name": "Arts"}]} }',
  },
  [CHANNEL_CONTROLS.LANGUAGE]: {
    linkName: '言語',
    modalTitle: 'チャンネル / 言語',
    text: "チャンネルの言語です。<br>RFC 5646 で指定された形式のフィードの主要言語です。" +
      "通常は ISO 639-1 の 2 文字の言語タグで、必要に応じて地域タグが続きます。" +
      "（例: en または en-US。）",
    rss: '<channel><language>en-us</language></channel>',
    json: '{ "language": "en-us" }',
  },
  [CHANNEL_CONTROLS.DESCRIPTION]: {
    linkName: '説明',
    modalTitle: 'チャンネル / 説明',
    text: "チャンネルの説明です。<br>" +
      "このチャンネルがポッドキャストの場合、説明に使用できるテキストは最大 4000 文字です。これは Apple Podcasts の要件です。<br>" +
      "ブログの場合は、説明に好きなだけ文字を書くことができます。",
    rss: '<channel><description><![CDATA[ <p>some html here</p> ]]></description></channel>',
    json: '{ "description": "<p>some html here</p>" }',
  },
  [CHANNEL_CONTROLS.ITUNES_TYPE]: {
    linkName: '<itunes:type>',
    modalTitle: 'チャンネル / <itunes:type>',
    text: "番組の種類です。<br>" +
      "番組がシリアル形式の場合は、このタグを使用する必要があります。<br>" +
      "値は次のいずれかです。<br>" +
      "<b>Episodic</b>（デフォルト）。エピソードを特定の順序なしで視聴してもらう場合に指定します。Apple Podcasts は新しいエピソードを先に表示し、各エピソードの公開日（必須）を表示します。シーズンに分けている場合は最新のシーズンが先に表示され、それ以外の場合は公開年ごとに新しいものから順にグループ化されます。<br>" +
      "新しい購読者には、Apple Podcasts がライブラリに最新のエピソードを追加します。<br>" +
      "<b>Serial</b>。エピソードを順番に視聴してもらう場合に指定します。Apple Podcasts は古いエピソードを先に表示し、各エピソードのエピソード番号（必須）を表示します。シーズンに分けている場合は最新のシーズンが先に表示され、各エピソードに itunes:episode 番号を指定する必要があります。",
    rss: '<channel><itunes:type>episodic</itunes:type></channel>',
    json: '{ "_microfeed": {"itunes:type": "episodic"} }',
  },
  [CHANNEL_CONTROLS.ITUNES_EMAIL]: {
    linkName: '<itunes:email>',
    modalTitle: 'チャンネル / <itunes:email>',
    text: "ポッドキャスト所有者の連絡先メールアドレスです。RSS フィードで公開されます。多くのポッドキャストプラットフォームでは、ポッドキャストの所有権を確認するためにこのメールアドレスを必要とします。",
    rss: '<channel><itunes:owner><itunes:email>myname@mycompany.com</itunes:email></itunes:owner></channel>',
    json: '{ "_microfeed": {"itunes:email": "myname@mycompany.com"} }',
  },
  [CHANNEL_CONTROLS.COPYRIGHT]: {
    linkName: '著作権',
    modalTitle: 'チャンネル / 著作権',
    text: "番組の著作権情報です。<br>" +
      "年を自動的に最新に保つには <code>{{current_year}}</code> を使用します。" +
      "microfeed は入力された変数をそのまま保存し、公開ページやフィードで現在の UTC の年に置き換えます。<br>" +
      "たとえば、<code>© {{current_year}} Publisher</code> は現在 " +
      `<em>© ${currentYear} Publisher</em> と表示されます。ここで使用できるのは <code>{{current_year}}</code> だけです。`,
    rss: `<channel><copyright>© ${currentYear} Publisher</copyright></channel>`,
    json: `{ "_microfeed": {"copyright": "© ${currentYear} Publisher"} }`,
  },
  [CHANNEL_CONTROLS.ITUNES_TITLE]: {
    linkName: '<itunes:title>',
    modalTitle: 'チャンネル / <itunes:title>',
    text: "Apple Podcasts 用の番組タイトルです。<br>" +
      "itunes:title は、Apple Podcasts での番組名を明確かつ簡潔に表す文字列です。",
    rss: '<channel><itunes:title>a title here</itunes:title></channel>',
    json: '{ "_microfeed": {"itunes:title": "a title here"} }',
  },
  [CHANNEL_CONTROLS.ITUNES_EXPLICIT]: {
    linkName: '<itunes:explicit>',
    modalTitle: 'チャンネル / <itunes:explicit>',
    text: "ポッドキャストの親向け注意情報です。<br>" +
      "yes を指定すると露骨な内容を含むことを示し、Apple Podcasts はポッドキャストに「Explicit」の注意アイコンを表示します。<br>" +
      "露骨な内容を含むポッドキャストは、一部の Apple Podcasts の地域では利用できません。<br>" +
      "no を指定すると露骨な言葉や成人向け内容を含まないことを示し、Apple Podcasts は「Clean」の注意アイコンを表示します。",
    rss: '<channel><itunes:explicit>true</itunes:explicit></channel>',
    json: '{ "_microfeed": {"itunes:explicit": true} }',
  },
  [CHANNEL_CONTROLS.ITUNES_BLOCK]: {
    linkName: '<itunes:block>',
    modalTitle: 'チャンネル / <itunes:block>',
    text: "Apple Podcasts でのポッドキャストの表示 / 非表示の状態です。<br>" +
      "番組を Apple のディレクトリから削除したい場合は 'yes' を選択します。<br>" +
      "itunes:block タグに 'yes' を指定すると、ポッドキャスト全体が Apple Podcasts に表示されなくなります。<br>" +
      "'yes' 以外の値を指定しても効果はありません。",
    rss: '<channel><itunes:block>Yes</itunes:block></channel>',
    json: '{ "_microfeed": {"itunes:block": true} }',
  },
  [CHANNEL_CONTROLS.ITUNES_COMPLETE]: {
    linkName: '<itunes:complete>',
    modalTitle: 'チャンネル / <itunes:complete>',
    text: "ポッドキャストの更新状況です。<br>" +
      "今後この番組でエピソードを公開しない場合は 'yes' を選択します。<br>" +
      "itunes:complete タグに 'yes' を指定すると、ポッドキャストが完結しており、今後エピソードを投稿しないことを示します。<br>" +
      "'yes' 以外の値を指定しても効果はありません。",
    rss: '<channel><itunes:complete>Yes</itunes:complete></channel>',
    json: '{ "_microfeed": {"itunes:complete": true} }',
  },
  [CHANNEL_CONTROLS.ITUNES_NEW_RSS_URL]: {
    linkName: '<itunes:new-rss-url>',
    modalTitle: 'チャンネル / <itunes:new-rss-url>',
    text: "新しいポッドキャストの RSS フィード URL です。<br>" +
      "ポッドキャストのフィード URL を変更した場合は、新しいフィードでこのタグを使用してください。<br>" +
      "itunes:new-feed-url タグを使用すると、ポッドキャストが配置されている URL を手動で変更できます。<br>" +
      "既存の購読者が移行するまで、古いフィードは維持してください。ポッドキャストの RSS フィード URL の更新方法を確認してください。<br>" +
      "注: itunes:new-feed-url タグは新しいフィード URL を Apple Podcasts に通知します。Apple Podcasts には表示されません。",
    rss: '<channel><itunes:new-rss-url>https://a-new-rss-url.com/feed</itunes:new-rss-url></channel>',
    json: '{ "_microfeed": {"itunes:new-rss-url": "https://a-new-rss-url.com/feed"} }',
  },
} satisfies Record<
  typeof CHANNEL_CONTROLS[keyof typeof CHANNEL_CONTROLS],
  AdminHelpContent
>;
