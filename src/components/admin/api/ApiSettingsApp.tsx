import {type ReactNode, useState} from "react";

import ApiDocsLinks from "@/components/admin/api/ApiDocsLinks";
import AdminSwitch from "@/components/admin/shared/AdminSwitch";
import SettingsBase from "@/components/admin/settings/SettingsBase";
import {showToast} from "@/client/ToastUtils";
import {
  type ApiAccessSettings,
  updateApiAccessEnabled,
} from "@/shared/Api";
import {API_BASE_PATH} from "@/shared/ApiVersion";
import {ADMIN_URLS} from "@/shared/StringUtils";

interface Props {
  initialSettings: ApiAccessSettings;
}

export default function ApiSettingsApp({initialSettings}: Props) {
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);

  const save = async (next: ApiAccessSettings) => {
    const previous = settings;
    setSettings(next);
    setSaving(true);
    try {
      const response = await fetch(ADMIN_URLS.ajaxApiSettings(), {
        body: JSON.stringify(next),
        headers: {"content-type": "application/json"},
        method: "POST",
      });
      if (!response.ok) throw new Error("保存に失敗しました。");
      showToast("API 設定を更新しました。", "success");
    } catch {
      setSettings(previous);
      showToast("API 設定の更新に失敗しました。もう一度お試しください。", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsBase
      description="連携からのアクセスと API ドキュメントの公開を管理します。"
      title="利用可否"
    >
      <div>
        <SettingRow
          checked={settings.enabled}
          description={`外部の連携が API キーを使って ${API_BASE_PATH}* を呼び出せるようにします。これをオフにすると API ドキュメントの公開も停止し、これらのルートは 404 を返します。ダッシュボードや管理画面のログインには影響しません。`}
          disabled={saving}
          label="API アクセスを有効化"
          onChange={(enabled) => save(updateApiAccessEnabled(settings, enabled))}
        />
        <div className="border-t pt-5">
          <div className="ml-4 divide-y border-l-2 border-border pl-5 sm:ml-6 sm:pl-6">
            <SettingRow
              checked={settings.publicDocsEnabled}
              description="対話型 API ドキュメント、OpenAPI ファイル、llms.txt ファイルを公開します。AI エージェントのワークフローに推奨されます。公開するには API アクセスを有効化する必要があります。"
              disabled={saving || !settings.enabled}
              label="API ドキュメントを公開"
              onChange={(publicDocsEnabled) =>
                save({...settings, publicDocsEnabled})
              }
            >
              <ApiDocsLinks className="mt-2" />
            </SettingRow>
          </div>
        </div>
      </div>
    </SettingsBase>
  );
}

function SettingRow({
  checked,
  description,
  disabled,
  label,
  onChange,
  children,
}: {
  checked: boolean;
  children?: ReactNode;
  description: string;
  disabled: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 py-5 first:pt-0 last:pb-0 sm:flex-row sm:items-start">
      <div className="max-w-3xl">
        <h2 className="font-medium">{label}</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
        {children}
      </div>
      <AdminSwitch
        checked={checked}
        disabled={disabled}
        label={checked ? "オン" : "オフ"}
        onCheckedChange={onChange}
      />
    </div>
  );
}
