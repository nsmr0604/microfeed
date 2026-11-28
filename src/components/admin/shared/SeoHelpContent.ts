import type {AdminHelpContent} from "./AdminHelpLabel";

// These examples describe the public feed and generated metadata, not editor state.
const jsonLd = (type: string, properties: Record<string, unknown>) =>
  `<script type="application/ld+json">\n${JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [{"@type": type, ...properties}],
  }, null, 2)}\n</script>`;

export function getSeoHelpContent(isItem: boolean) {
  const scope = isItem ? "アイテム" : "チャンネル";
  const json = (fields: Record<string, unknown>) => JSON.stringify(isItem ? {items: [fields]} : fields, null, 2);
  const help = (linkName: string, content: Omit<AdminHelpContent, "linkName" | "modalTitle">): AdminHelpContent => ({
    linkName,
    modalTitle: `${scope} / ${linkName}`,
    jsonNote: isItem
      ? "JSON Feed の抜粋: これらのフィールドは items 内のエントリに属します。アイテム API でもアイテム オブジェクトに同じフィールドが使用されます。"
      : "JSON Feed の抜粋: これらのフィールドはフィードのルートに属します。チャンネル API でもチャンネル オブジェクトに同じフィールドが使用されます。",
    ...content,
  });
  const publisherHelp = (linkName: string, text: string, publisher: Record<string, unknown>) => help(linkName, {
    text,
    html: jsonLd("WebSite", {publisher: {name: "Example publisher", ...Object.fromEntries(
      Object.entries(publisher).map(([key, value]) => [key === "type" ? "@type" : key === "same_as" ? "sameAs" : key, value]),
    )}}),
    htmlNote: "生成される JSON-LD グラフからの抜粋です。発行元の詳細はアイテム ページにも表示されます。名前は上の発行元から取得されます。",
    json: json({_microfeed: {publisher: {name: "Example publisher", ...publisher}}}),
  });
  const socialImage = {
    url: "https://example.com/social.jpg", width: 1200, height: 630, mime_type: "image/jpeg",
  };
  const author = {name: "Alex Smith", type: "Person", url: "https://example.com/alex/"};

  return {
    title: help("SEO タイトル", {
      text: "検索エンジンやソーシャル ネットワークに提案されるタイトルで、ブラウザーのタブにも表示されます。" +
        `空欄にすると${scope}のタイトルが使用されます。${scope}の名前や RSS のタイトルは変更されません。`,
      html: '<title>A title for search and sharing</title>\n' +
        '<meta property="og:title" content="A title for search and sharing">\n' +
        '<meta name="twitter:title" content="A title for search and sharing">',
      htmlNote: "明示的に SEO タイトルを設定すると、これらのテーマ タグは置き換えられます。上書きがない場合、既存のカスタム テーマのメタデータが既定値より優先されます。",
      json: json({_microfeed: {seo: {title: "A title for search and sharing"}}}),
    }),
    description: help("SEO 説明", {
      text: "検索エンジンやソーシャル ネットワークに提案される短い要約です。空欄にすると" +
        `${scope}の説明文から抽出したプレーンテキストの要約が使用されます。本文の説明や RSS フィードは変更されません。`,
      html: '<meta name="description" content="A short summary of this content.">\n' +
        '<meta property="og:description" content="A short summary of this content.">\n' +
        '<meta name="twitter:description" content="A short summary of this content.">',
      htmlNote: "明示的に SEO 説明を設定すると、これらのテーマ タグは置き換えられます。検索エンジンやソーシャル ネットワークが別の抜粋を選択する場合があります。",
      json: json({_microfeed: {seo: {description: "A short summary of this content."}}}),
    }),
    slug: help("アイテム URL", {
      text: "サイト上でのこのアイテム ページのアドレスです。<code>/i/</code> 以降の部分を入力し、[URL を適用] を選択して保存します。" +
        "以前のページ アドレスは新しいアドレスへリダイレクトされ、その後のタイトル編集では保存済みのアドレスが維持されます。<br><br>" +
        "リンクが空欄の場合、このアドレスは検索エンジンに提案される正規 URL にもなります。" +
        "上で有効なリンクが設定されている場合は、正規 URL と <code>og:url</code> でそちらが優先されます。",
      html: '<link rel="canonical" href="https://example.com/i/my-story/">\n' +
        '<meta property="og:url" content="https://example.com/i/my-story/">',
      htmlNote: "リンクを空欄にした例です。正規 URL は生成される JSON-LD グラフの url にも使用されます。",
      json: json({url: "https://example.com/i/my-story/", _microfeed: {slug: "my-story", web_url: "https://example.com/i/my-story/"}}),
      jsonNote: "JSON Feed アイテムの抜粋です。ローカル アドレスを変更するには、アイテム API で _microfeed.slug を設定します。_microfeed.web_url は生成される読み取り専用フィールドです。url はリンク欄に対応します。",
    }),
    language: help("アイテムの言語", {
      text: "このアイテムの言語を、<code>en</code> や <code>en-US</code> などの言語タグで指定します。" +
        "チャンネルから継承を選択するとチャンネルの言語が使用されます。これはコンテンツの言語を示すもので、翻訳は行われません。",
      html: '<html lang="en-US">\n\n' + jsonLd("WebPage", {inLanguage: "en-US"}),
      htmlNote: "ページのルート要素と JSON-LD グラフからの抜粋です。生成される他のアイテムのグラフ項目も同じ言語が使用されます。",
      json: json({language: "en-US"}),
      jsonNote: "JSON Feed アイテムの抜粋です。language はアイテムのトップレベル フィールドです。継承の場合、アイテムのフィールドは省略され、フィードの language が既定値として使用されます。",
    }),
    image: help("ソーシャル画像", {
      text: "リンクが共有されたときに提案される画像です。JPEG または PNG をアップロードし、1200 × 630 に切り抜きます。" +
        (isItem ? "フォールバックの順序は、このアイテムのソーシャル画像、このアイテムのカバー画像、チャンネルのソーシャル画像、チャンネル画像の順です。"
          : "ソーシャル画像を削除すると、チャンネル画像がフォールバックとして復元されます。") +
        " RSS フィードのカバー画像は置き換えられません。",
      html: '<meta property="og:image" content="https://example.com/social.jpg">\n' +
        '<meta property="og:image:width" content="1200">\n' +
        '<meta property="og:image:height" content="630">\n' +
        '<meta property="og:image:type" content="image/jpeg">\n' +
        '<meta name="twitter:card" content="summary_large_image">\n' +
        '<meta name="twitter:image" content="https://example.com/social.jpg">',
      htmlNote: "実際に使用される画像 URL は、生成される JSON-LD グラフの image にも使用されます。明示的なソーシャル画像が設定されていない場合、既存のカスタム テーマの画像タグが適用されることがあります。",
      json: json({_microfeed: {seo: {social_image: socialImage}}}),
    }),
    alt: help("ソーシャル画像の代替テキスト", {
      text: "画像を見ることができない人のために、カスタムのソーシャル画像を簡潔に説明します。" +
        "画像の重要な内容を説明してください。このテキストはソーシャル画像に属し、本文の説明は変更されません。",
      html: '<meta property="og:image:alt" content="A mountain reflected in a lake">\n' +
        '<meta name="twitter:image:alt" content="A mountain reflected in a lake">',
      htmlNote: "実際に使用されるソーシャル画像に空でない代替テキストがある場合、これらのタグが生成されます。",
      json: json({_microfeed: {seo: {social_image: {...socialImage, alt: "A mountain reflected in a lake"}}}}),
    }),
    "publisher-type": publisherHelp("発行元の種類",
      "構造化データで発行元を個人または組織として示します。未指定の場合は種類が省略されます。" +
      "発行元の名前やポッドキャストのクレジットは変更されません。", {type: "Organization"}),
    "publisher-url": publisherHelp("発行元のプロフィール URL",
      "発行元に関する公式ページ（概要ページや個人プロフィールなど）です。" +
      "構造化データで発行元を特定します。チャンネルのウェブサイトや正規 URL は変更されません。",
      {url: "https://example.com/about/"}),
    profiles: publisherHelp("公式プロフィール リンク",
      "同一発行元の他の公式ページ（認証済みソーシャル プロフィールなど）です。HTTP または HTTPS の完全な URL を1行に1つ入力してください。" +
      "構造化データでは <code>sameAs</code> リンクとなり、検索エンジンがこれらのプロフィールと発行元を関連付けるのに役立ちます。",
      {same_as: ["https://social.example.com/publisher"]}),
    authors: help(isItem ? "アイテムの著者" : "既定の著者", {
      text: (isItem
        ? "このアイテムのクレジットに表示する个人或組織です。空でないリストはチャンネルの既定の著者に代わって使用されます。アイテムの著者をすべて削除すると既定値が継承されます。"
        : "アイテムに既定でクレジット表示される个人或組織です。アイテム独自の著者が設定されている場合、このリストは置き換えられます。") +
        " 各著者には名前、任意の個人または組織の種類、任意のプロフィール URL を設定できます。" +
        "これらの著者はポッドキャストの発行元や <code>itunes:author</code> を変更しません。",
      html: jsonLd("WebPage", {author: [{"@type": author.type, name: author.name, url: author.url}]}),
      htmlNote: "アイテム ページの JSON-LD グラフからの抜粋です。実際に使用される著者は生成される他のアイテムのグラフ項目にも表示されます。生成されるチャンネルのグラフには著者は含まれません。",
      json: json({authors: [{name: author.name, url: author.url}], _microfeed: {authors: [author]}}),
      jsonNote: "JSON Feed では authors に name と url が含まれます。_microfeed.authors 拡張には type も保存されます。" +
        (isItem ? "継承された著者はアイテムの authors に表示されます。_microfeed.authors はアイテム固有の著者に対してのみ存在します。"
          : "チャンネル API で _microfeed.authors を設定すると、ポッドキャストの発行元とは別に既定の著者を管理できます。"),
    }),
  };
}

export type SeoHelpField = keyof ReturnType<typeof getSeoHelpContent>;
