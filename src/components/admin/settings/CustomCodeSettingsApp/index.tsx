import React from 'react';
import {ArrowRightIcon} from "lucide-react";

import {Button} from "@/components/ui/button";
import {ADMIN_URLS} from "@/shared/StringUtils";
import SettingsBase from '../SettingsBase';
import {SETTINGS_CATEGORIES} from "@/shared/Constants";

function NavBlock({url, text}: {url: string; text: string}) {
  return (
    <Button
      className="h-auto min-h-14 w-full justify-between whitespace-normal px-5 py-4 text-left text-base"
      render={<a href={url} />}
      size="lg"
      variant="outline"
    >
      <span>{text}</span>
      <ArrowRightIcon aria-hidden="true" className="size-5" />
    </Button>
  );
}

export default class CustomCodeSettingsApp extends React.Component<any, any> {
  constructor(props: any) {
    super(props);
    this.state = {
      currentType: SETTINGS_CATEGORIES.CUSTOM_CODE,
    }
  }

  render() {
    const {submitting, submitForType} = this.props;
    const {currentType} = this.state;
    return (<SettingsBase
      title="ウェブサイトの外観とコード"
      submitting={submitting}
      submitForType={submitForType}
      currentType={currentType}
    >
      <div className="grid gap-6">
        <div>
          <NavBlock
            url={ADMIN_URLS.codeEditorSettings()}
            text="ウェブページ全体で共有する HTML コードを編集"
          />
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            公開ウェブページの <code>&lt;head&gt;</code> 内や <code>&lt;body&gt;</code> の先頭・末尾にコードを追加します。Google Analytics や Meta Pixel などのトラッキングスニペット、または独自の JavaScript や CSS に使用できます。
          </p>
        </div>

        <div>
          <NavBlock
            url={ADMIN_URLS.themesSettings()}
            text="バージョン管理されたテーマを管理"
          />
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            テーマのさまざまなバージョンをインストール、編集、プレビュー、有効化、ロールバックできます。
          </p>
        </div>
      </div>
    </SettingsBase>);
  }
}
