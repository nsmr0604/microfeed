import type {AdminHelpContent} from "./AdminHelpLabel";

export function getPodcastHelpContent(isItem: boolean) {
  const help = (linkName: string, text: string, rss: string, fields: Record<string, unknown>): AdminHelpContent => ({
    linkName, modalTitle: `${isItem ? "アイテム" : "チャンネル"} / ${linkName}`, text,
    rss: isItem ? `<item>\n${rss}\n</item>` : `<channel>\n${rss}\n</channel>`,
    json: JSON.stringify(isItem ? {items: [{_microfeed: {podcast: fields}}]} : {_microfeed: {podcast: fields}}, null, 2),
    jsonNote: "ポッドキャストのフィールドは _microfeed.podcast 拡張を使用します。API 更新では、省略したプロパティは保持され、null を指定するとプロパティがクリアされ、リストを指定するとリスト全体が置き換えられます。",
    rssReference: {label: "Podcasting 2.0 仕様", url: "https://github.com/Podcastindex-org/podcast-namespace/blob/main/docs/1.0.md"},
  });
  return {
    transcripts: help("文字起こし", "タイムスタンプ付きの VTT または SRT の文字起こしをリンク、またはアップロードします。複数の言語や形式を指定できます。" +
      "文字起こしは対応するポッドキャスト アプリでのアクセシビリティを向上させます。言語を省略すると、アプリはフィードの言語を使用します。Apple Podcasts では、Podcasts Connect で発行元提供の文字起こしを選択する必要がある場合もあります。",
    '<podcast:transcript url="https://example.com/episode.vtt" type="text/vtt" language="en" />',
    {transcripts: [{url: "https://example.com/episode.vtt", type: "text/vtt", language: "en"}]}),
    chapters: help("章", "エピソードを開始時刻と任意の画像・リンクを持つ名前付きセクションに分割します。" +
      "[章 JSON をアップロード] でファイルから一覧をインポートし、既存の章を置き換える前に内容を確認できます。" +
      "開始時刻は一意である必要があり、項目は時刻順に保存されます。microfeed は音声ファイルを変更せず、保存した項目から JSON の章ファイルを生成します。" +
      "サイトと RSS フィードが利用できる場合、このファイルは公開済みおよび限定公開のアイテムで利用できます。",
    '<podcast:chapters url="https://example.com/i/episode-id/chapters.json" type="application/json+chapters" />',
    {chapters: [{startTime: 0, title: "Introduction"}, {startTime: 90, title: "Main discussion", url: "https://example.com/notes/"}]}),
    people: help("司会者、ゲスト、クレジット", "ポッドキャストに参加している人物を、名前、役割、プロフィール リンク、写真とともにクレジット表示します。" +
      (isItem ? "エピソードのリストはチャンネルの出演者すべてに代わって使用されるため、司会者とゲストの両方を含めてください。リストを空にするとチャンネルの出演者が継承されます。"
        : "ここにレギュラーの出演者を列挙します。エピソードが独自の出演者でこのリストを置き換えることができます。") +
      " ポッドキャストの出演者は SEO の著者やポッドキャストの発行元とは別です。",
    '<podcast:person role="host" group="cast" href="https://example.com/alex/" img="https://example.com/alex.jpg">Alex Smith</podcast:person>',
    {people: [{name: "Alex Smith", role: "host", group: "cast", href: "https://example.com/alex/", img: "https://example.com/alex.jpg"}]}),
    funding: help("番組を支援する", "寄付やメンバーシップのリンクを、対応するポッドキャスト アプリでリスナーに表示するラベルとともに追加します（例: 番組を支援する、メンバーになる）。",
    '<podcast:funding url="https://example.com/support/">Support the show</podcast:funding>',
    {funding: [{label: "Support the show", url: "https://example.com/support/"}]}),
    license: help("コンテンツのライセンス", "ポッドキャストの音声または動画に適用されるライセンスを宣言します。一覧からライセンスを選択するか、カスタム識別子とライセンス全文へのリンクを入力します。" +
      (isItem ? "エピソードのライセンスはチャンネルのライセンスより優先されます。削除するとチャンネルのライセンスが継承されます。" : "独自のライセンスがないエピソードの既定ライセンスです。") +
      " このフィールドは別途設定する著作権表記は変更しません。",
    '<podcast:license>cc-by-4.0</podcast:license>', {license: {identifier: "cc-by-4.0"}}),
    locked: help("フィード インポート ロック", "他のポッドキャスト ホスティング プラットフォームに、このフィードのインポートを拒否するよう求めます。別のホストに移行する前にロックを解除してください。" +
      "これは通知信号であり、フィードを非公開にしたりリスナーを制限したりするものではありません。未指定の場合はタグが省略されます。この設定で所有者のメール アドレスが公開されることはありません。",
    '<podcast:locked>yes</podcast:locked>', {locked: true}),
  };
}
