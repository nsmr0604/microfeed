import React from "react";

import {showToast} from "@/client/ToastUtils";
import AdminInput from "@/components/admin/shared/AdminInput";
import {Button} from "@/components/ui/button";
import {SETTINGS_CATEGORIES} from "@/shared/Constants";
import {
  isLocalDevelopmentHostname,
  isValidPublicBucketUrl,
  normalizePublicBucketUrl,
  resolvePublicBucketUrl,
} from "@/shared/StringUtils";
import SettingsBase from "../SettingsBase";

export const MEDIA_FILE_STORAGE_SUBMIT_KEY = "media-file-storage";

export default class MediaFileStorageSettingsApp extends React.Component<any, any> {
  constructor(props: any) {
    super(props);

    const savedSettings = props.feed.settings?.[
      SETTINGS_CATEGORIES.WEB_GLOBAL_SETTINGS
    ] ?? {};
    const isLocalDevelopment = isLocalDevelopmentHostname(
      window.location.hostname,
    );
    const publicBucketUrl = resolvePublicBucketUrl(
      savedSettings.publicBucketUrl || "/media/",
      window.location.hostname,
    );
    this.state = {
      isLocalDevelopment,
      publicBucketUrl,
      savedPublicBucketUrl: publicBucketUrl,
    };
  }

  render() {
    const {
      isLocalDevelopment,
      publicBucketUrl,
      savedPublicBucketUrl,
    } = this.state;
    const {submitting, submitForType, setChanged} = this.props;
    const changed = publicBucketUrl !== savedPublicBucketUrl;
    const submittingForThis = submitForType === MEDIA_FILE_STORAGE_SUBMIT_KEY;

    return (
      <SettingsBase
        currentType={MEDIA_FILE_STORAGE_SUBMIT_KEY}
        submitForType={submitForType}
        submitting={submitting}
        title="メディアファイルの保存先"
      >
        <AdminInput
          customClass="text-xs"
          customLabelClass="m-input-label-small"
          disabled={isLocalDevelopment}
          extraParams={{
            inputMode: "url",
            spellCheck: false,
          }}
          label="R2 公開バケット URL"
          type="text"
          value={publicBucketUrl}
          onChange={(event: any) => this.setState(
            {publicBucketUrl: event.target.value},
            () => setChanged(),
          )}
        />
        <p className="mt-2 text-xs text-helper-color">
          {isLocalDevelopment
            ? "ローカル開発では、アップロードしたファイルは常にローカルの R2 バインディングを使用し、/media/ 経由で配信されます。"
            : <>
              <code>/media/</code> のままにすると、アップロードしたファイルはこの Worker 経由で配信されます。必要に応じて、{
              " "
              }<a
                className="underline"
                href="https://developers.cloudflare.com/r2/buckets/public-buckets/#custom-domains"
                rel="noopener noreferrer"
                target="_blank"
              >
                R2 バケットにカスタムドメインを接続する
              </a>{" "}その完全な URL をここに入力してください。例:{
              " "
              }<code>https://media.example.com/</code>。
            </>}
        </p>
        {changed && (
          <div className="mt-5 flex justify-end">
            <Button
              disabled={submittingForThis || submitting}
              type="button"
              onClick={async (event) => {
                const normalizedPublicBucketUrl = normalizePublicBucketUrl(
                  publicBucketUrl,
                );
                if (
                  normalizedPublicBucketUrl &&
                  !isValidPublicBucketUrl(normalizedPublicBucketUrl)
                ) {
                  showToast(
                    "無効な URL です。/media/ または http:// もしくは https:// で始まる完全な URL を指定してください。" +
                      "例: https://media.example.com/",
                    "error",
                    5000,
                  );
                  return;
                }
                const saved = await this.props.onSubmit(
                  event,
                  SETTINGS_CATEGORIES.WEB_GLOBAL_SETTINGS,
                  {publicBucketUrl: normalizedPublicBucketUrl},
                  [],
                  MEDIA_FILE_STORAGE_SUBMIT_KEY,
                );
                if (saved) {
                  this.setState({
                    publicBucketUrl: normalizedPublicBucketUrl,
                    savedPublicBucketUrl: normalizedPublicBucketUrl,
                  });
                }
              }}
            >
              {submittingForThis ? "更新中..." : "更新"}
            </Button>
          </div>
        )}
      </SettingsBase>
    );
  }
}
