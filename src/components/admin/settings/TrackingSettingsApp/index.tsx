import React from 'react';
import AdminTextarea from "@/components/admin/shared/AdminTextarea";
import {Button} from "@/components/ui/button";
import {buildAudioUrlWithTracking} from "@/shared/StringUtils";
import SettingsBase from '../SettingsBase';
import {SETTINGS_CATEGORIES} from "@/shared/Constants";

export default class TrackingSettingsApp extends React.Component<any, any> {
  constructor(props: any) {
    super(props);

    const currentType = SETTINGS_CATEGORIES.ANALYTICS;
    const {feed} = props;
    let trackingUrls = '';
    if (feed.settings && feed.settings[currentType]) {
      trackingUrls = feed.settings[currentType].urls || [];
      trackingUrls = (trackingUrls as any).join('\n');
    }
    this.state = {
      trackingUrls,
      savedTrackingUrls: trackingUrls,
      currentType,
    };
  }

  render() {
    const {trackingUrls, savedTrackingUrls, currentType} = this.state;
    const {submitting, submitForType, setChanged} = this.props;
    const urls = trackingUrls.trim() !== '' ? trackingUrls.trim().split(/\n/) : [];
    const changed = trackingUrls !== savedTrackingUrls;
    const submittingForThis = submitForType === currentType;
    const exampleAudio = 'https://example.com/audio.mp3';
    return (<SettingsBase
      title="トラッキング URL"
      submitting={submitting}
      submitForType={submitForType}
      currentType={currentType}
    >
      <div>
        <AdminTextarea
          placeholder="トラッキング URL を 1 行ずつ入力してください（例: https://op3.dev/e/ や https://pdst.fm/e/）"
          value={trackingUrls}
          onChange={(e: any) => this.setState({trackingUrls: e.target.value}, () => setChanged())}
        />
      </div>
      <div className="mt-4 text-xs text-helper-color">
        microfeed はメディアファイルの URL の前にサードパーティーのトラッキング URL（例: <a href="https://op3.dev/">OP3</a>, <a
        href="http://analytics.podtrac.com/">Podtrac</a>...）を自動的に追加するため、ダウンロード数を簡単に追跡できます。これは<a href="https://lowerstreet.co/blog/podcast-tracking" target="_blank" rel="noopener noreferrer">ポッドキャスト業界で一般的な手法</a>。
      </div>
      {urls.length > 0 && <div className="mt-4 text-xs break-all text-helper-color">
        <div className="mb-2">
          例: 音声 URL が {exampleAudio} の場合、RSS フィード内の最終的な URL は次のようになります:
        </div>
        <b>{buildAudioUrlWithTracking(exampleAudio, urls)}</b>
      </div>}
      {changed && <div className="mt-5 flex justify-end">
        <Button
          disabled={submittingForThis || submitting}
          type="button"
          onClick={(e: any) => {
            const submittedTrackingUrls = trackingUrls;
            void Promise.resolve(this.props.onSubmit(e, currentType, {urls}))
              .then((updated) => {
                if (updated) {
                  this.setState({savedTrackingUrls: submittedTrackingUrls});
                }
              });
          }}
        >
          {submittingForThis ? '更新中...' : '更新'}
        </Button>
      </div>}
    </SettingsBase>);
  }
}
