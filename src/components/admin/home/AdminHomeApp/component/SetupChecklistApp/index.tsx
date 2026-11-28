import {CircleArrowRightIcon, CircleCheckIcon} from "lucide-react";
import React, {useEffect, useState} from "react";

import {showToast} from "@/client/ToastUtils";
import Requests from "@/client/requests";
import {Button} from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {ONBOARDING_TYPES} from "@/shared/Constants";
import {managementCommand} from "@/shared/ManagementCli";
import {
  ADMIN_URLS,
  normalizeR2CustomDomainUrl,
} from "@/shared/StringUtils";
import type {
  AdminProtectionStatus,
  FeedContent,
  OnboardingCheck,
  OnboardingResult,
} from "@/types";

function CloudflareValue({children}: {children: React.ReactNode}) {
  return (
    <code className="font-semibold text-cloudflare-orange">{children}</code>
  );
}

function CheckListItem({
  children,
  onboardState,
  title,
}: any) {
  return (
    <div className="flex">
      <div className="mr-4">
        {onboardState.ready
          ? <CircleCheckIcon className="w-6 text-green-500" />
          : <CircleArrowRightIcon className="w-6 text-muted-color" />}
      </div>
      <details className="w-full" open={!onboardState.ready}>
        <summary className="cursor-pointer mb-4 font-semibold hover:opacity-50">
          {title}
        </summary>
        <div className="mb-8 text-sm text-helper-color">{children}</div>
      </details>
    </div>
  );
}

interface AdminProtectionDescriptionProps extends AdminProtectionStatus {
  dashboardUrl?: string;
}

function CloudflareAccessLink({dashboardUrl}: {dashboardUrl?: string}) {
  const label = "Cloudflare Zero Trust Access";
  return dashboardUrl
    ? (
      <a
        className="font-medium underline"
        href={dashboardUrl}
        rel="noopener noreferrer"
        target="_blank"
      >
        {label}
      </a>
    )
    : label;
}

export function AdminProtectionDescription({
  builtInLogin,
  cloudflareAccess,
  dashboardUrl,
}: AdminProtectionDescriptionProps) {
  if (builtInLogin && cloudflareAccess) {
    return (
      <>
        ダッシュボードは組み込みのメールアドレスとパスワードによるログインで保護されています。{" "}
        このリクエストでは <CloudflareAccessLink dashboardUrl={dashboardUrl} /> による認証も検出され、第 2 の関門となっています。
      </>
    );
  }

  if (builtInLogin) {
    return (
      <>
        ダッシュボードは組み込みのメールアドレスとパスワードによるログインで保護されています。{" "}
        このリクエストでは <CloudflareAccessLink dashboardUrl={dashboardUrl} /> は検出されませんでした。任意の第 2 の関門として追加するには{" "}
        <CloudflareValue>{managementCommand("access")}</CloudflareValue> を実行してください。
      </>
    );
  }

  if (cloudflareAccess) {
    return (
      <>
        このリクエストでは <CloudflareAccessLink dashboardUrl={dashboardUrl} /> による認証が検出されました。組み込みのメールアドレスとパスワードによるログインは無効です。
      </>
    );
  }

  return (
    <>
      ダッシュボードの保護は検出されませんでした。組み込みのメールアドレスとパスワードによるログインは無効で、このリクエストでは{" "}
      <CloudflareAccessLink dashboardUrl={dashboardUrl} /> による認証も検出されませんでした。管理画面にアクセスできる人は誰でもコンテンツを変更できる可能性があります。{" "}
      <CloudflareValue>{managementCommand("auth setup")}</CloudflareValue> でログインを追加するか、{" "}
      <CloudflareValue>{managementCommand("access")}</CloudflareValue> で Cloudflare Access を設定してください。
    </>
  );
}

interface SiteCustomDomainDescriptionProps {
  dashboardUrl?: string;
  workerName?: string;
}

const CUSTOM_DOMAIN_DOCUMENTATION_URL =
  "https://docs.microfeed.org/manage/domains-and-access/";

export function SiteCustomDomainDescription({
  dashboardUrl,
  workerName,
}: SiteCustomDomainDescriptionProps) {
  return (
    <>
      {dashboardUrl
        ? (
          <>
            <a
              className="font-medium underline"
              href={dashboardUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              Cloudflare で{" "}
              {workerName
                ? <CloudflareValue>{workerName}</CloudflareValue>
                : "Worker"}{" "}
              のドメイン設定を開き
            </a>カスタムホスト名を追加してください。{" "}
          </>
        )
        : (
          <>
            Cloudflare でこのインストールの Worker を開き、ドメイン設定に移動してカスタムホスト名を追加してください。{" "}
          </>
        )}
      Cloudflare ダッシュボードから始めることをおすすめします。{" "}
      <CloudflareValue>{managementCommand("domain")}</CloudflareValue> でカスタムドメインを更新することもできます。{" "}
      <a
        className="font-medium underline"
        href={CUSTOM_DOMAIN_DOCUMENTATION_URL}
        rel="noopener noreferrer"
        target="_blank"
      >
        カスタムドメインの詳細を確認する。
      </a>
    </>
  );
}

interface MediaDeliveryDescriptionProps {
  bucketName?: string;
  configured?: boolean;
  dashboardUrl?: string;
  error?: string;
  mediaDomainUrl: string;
  onChange: (value: string) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  saving: boolean;
  suggestedUrl?: string;
}

export function MediaDeliveryDescription({
  bucketName,
  configured = false,
  dashboardUrl,
  error,
  mediaDomainUrl,
  onChange,
  onSubmit,
  saving,
  suggestedUrl,
}: MediaDeliveryDescriptionProps) {
  const suggestion = suggestedUrl ?? "https://media.example.com/";
  const normalizedSuggestion = normalizeR2CustomDomainUrl(suggestion);
  const suggestedHostname = normalizedSuggestion
    ? new URL(normalizedSuggestion).hostname
    : "media.example.com";

  return (
    <div className="space-y-4">
      {configured
        ? (
          <p>
            アップロードされた画像、音声、動画、ドキュメントは、この R2 カスタムドメインを使用するように設定されています。
          </p>
        )
        : (
          <p>
            アップロードされた画像、音声、動画、ドキュメントは現在 Cloudflare Worker 経由で配信されています。動作はしますが、キャッシュされないリクエストは遅くなる可能性があり、Worker と R2 の両方の課金対象使用量に計上される場合があります。
          </p>
        )}
      <p>
        この R2 バケットにカスタムドメインを直接接続すると、Cloudflare がメディアを閲覧者に近い場所でキャッシュできます。メディアの読み込みが速くなり、R2 に到達するリクエストが減るため、今後の料金を抑えられる可能性があります。
      </p>
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          {dashboardUrl
            ? (
              <a
                className="font-medium underline"
                href={dashboardUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                {bucketName
                  ? <CloudflareValue>{bucketName}</CloudflareValue>
                  : "R2"}{" "}
                バケットのドメイン設定を開く
              </a>
            )
            : (
              <span>
                Cloudflare ダッシュボードでこのインストールの R2 バケットを開き、<strong>設定</strong>を開いてください。
              </span>
            )}
        </li>
        <li>
          <strong>カスタムドメイン</strong> で <CloudflareValue>{suggestedHostname}</CloudflareValue> のような別のホスト名を接続し、ステータスが Active になるまで待ってください。
        </li>
        <li>そのホスト名を下のフィールドにコピーして保存してください。</li>
      </ol>
      <p>
        <CloudflareValue>r2.dev</CloudflareValue> で終わる公開開発 URL は使用しないでください。Cloudflare はその URL にレート制限を適用し、本番向けのエッジキャッシュを提供しません。
      </p>
      <form className="space-y-3" onSubmit={onSubmit}>
        <Field data-invalid={Boolean(error)}>
          <FieldLabel htmlFor="r2-custom-domain">R2 カスタムドメイン</FieldLabel>
          <Input
            aria-describedby="r2-custom-domain-help"
            aria-invalid={Boolean(error)}
            autoCapitalize="none"
            autoCorrect="off"
            disabled={saving}
            id="r2-custom-domain"
            inputMode="url"
            onChange={(event) => onChange(event.target.value)}
            placeholder={suggestion}
            spellCheck={false}
            type="text"
            value={mediaDomainUrl}
          />
          <FieldDescription id="r2-custom-domain-help">
            完全な HTTPS アドレスを使用してください。ホスト名のみを貼り付けてもかまいません。microfeed が <code>https://</code> を追加します。
          </FieldDescription>
          <FieldError>{error}</FieldError>
        </Field>
        <Button disabled={saving} type="submit">
          {saving ? "保存中..." : "メディアドメインを保存"}
        </Button>
      </form>
    </div>
  );
}

export function MediaStorageDescription({
  bucketName,
  dashboardUrl,
  state,
}: {
  bucketName?: string;
  dashboardUrl?: string;
  state: "disabled" | "pending" | "ready";
}) {
  if (state === "ready") {
    return (
      <>
        バケット{" "}
        {bucketName
          ? <CloudflareValue>{bucketName}</CloudflareValue>
          : "このインスタンス用に設定済み"}{" "}
        で R2 へのメディアアップロードが有効です。
      </>
    );
  }
  if (state === "disabled") {
    return (
      <>
        このインスタンスではメディアアップロードが無効です。テキストの公開と外部 URL は引き続き利用できます。後で有効にするには{" "}
        <CloudflareValue>{managementCommand("deploy --enable-r2")}</CloudflareValue> を実行してください。
      </>
    );
  }
  return (
    <>
      Cloudflare R2 の登録手続きが完了するまで、このインストールではメディアアップロードなしで実行されています。{" "}
      {dashboardUrl
        ? (
          <a
            className="font-medium underline"
            href={dashboardUrl}
            rel="noopener noreferrer"
            target="_blank"
          >
            Cloudflare で R2 を有効化
          </a>
        )
        : "Cloudflare ダッシュボードで R2 を有効化"}
      。Cloudflare が要求した場合は請求設定を完了し、その後{" "}
      <CloudflareValue>{managementCommand("deploy --enable-r2")}</CloudflareValue> を実行してください。
    </>
  );
}

interface SetupChecklistProps {
  feed: FeedContent;
  onboardingResult: OnboardingResult;
  onCompletionChange?: (complete: boolean) => void;
}

export default function SetupChecklistApp({
  feed,
  onboardingResult,
  onCompletionChange,
}: SetupChecklistProps) {
  const access: OnboardingCheck = onboardingResult.result[
    ONBOARDING_TYPES.PROTECTED_ADMIN_DASHBOARD
  ] ?? {ready: false, required: false};
  const customDomain: OnboardingCheck = onboardingResult.result[
    ONBOARDING_TYPES.CUSTOM_DOMAIN
  ] ?? {ready: false, required: false};
  const mediaDomain: OnboardingCheck = onboardingResult.result[
    ONBOARDING_TYPES.VALID_PUBLIC_BUCKET_URL
  ] ?? {ready: false, required: false};
  const mediaStorage: OnboardingCheck = onboardingResult.result[
    ONBOARDING_TYPES.MEDIA_STORAGE
  ] ?? {mediaStorageState: "ready", ready: true, required: false};
  const currentMediaUrl = normalizeR2CustomDomainUrl(
    feed.settings?.webGlobalSettings?.publicBucketUrl,
  );
  const [mediaDomainUrl, setMediaDomainUrl] = useState(
    currentMediaUrl || mediaDomain.suggestedUrl || "",
  );
  const [mediaDomainSaved, setMediaDomainSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const effectiveMediaDomain = {
    ...mediaDomain,
    ready: mediaDomain.ready || mediaDomainSaved,
  };
  const effectiveAllOk = Object.entries(onboardingResult.result).every(
    ([type, check]) =>
      Number(type) === ONBOARDING_TYPES.VALID_PUBLIC_BUCKET_URL
        ? effectiveMediaDomain.ready
        : check.ready,
  );
  const adminProtection = access.adminProtection ?? {
    builtInLogin: false,
    cloudflareAccess: false,
  };

  useEffect(() => {
    onCompletionChange?.(effectiveAllOk);
  }, [effectiveAllOk, onCompletionChange]);

  async function saveMediaDomain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedUrl = normalizeR2CustomDomainUrl(mediaDomainUrl);
    if (!normalizedUrl) {
      setError(
        "https://media.example.com/ のようなカスタム HTTPS ホスト名を入力してください。" +
          "公開 r2.dev URL は使用できません。",
      );
      return;
    }
    if (new URL(normalizedUrl).hostname === window.location.hostname) {
      setError(
        "microfeed 本体を配信しているドメインではなく、media.example.com のような " +
          "R2 専用の別ホスト名を使用してください。",
      );
      return;
    }

    setError("");
    setSaving(true);
    const currentWebSettings = feed.settings?.webGlobalSettings ?? {};
    try {
      await Requests.axiosPost(ADMIN_URLS.ajaxFeed(), {
        settings: {
          webGlobalSettings: {
            ...currentWebSettings,
            publicBucketUrl: normalizedUrl,
          },
        },
      });
      setMediaDomainUrl(normalizedUrl);
      setMediaDomainSaved(true);
      showToast("メディアドメインを更新しました。", "success");
    } catch (requestError: any) {
      setError(
        requestError.response
          ? "メディアドメインを保存できませんでした。もう一度お試しください。"
          : "ネットワークエラーです。ページを更新してもう一度お試しください。",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-[14px] border bg-card p-5 text-card-foreground shadow-xs">
      <div className="mb-4 text-lg font-semibold tracking-tight">セットアップ チェックリスト</div>
      {effectiveAllOk && (
        <div className="rounded-[10px] border border-green-700/40 bg-green-500/10 p-3 text-green-700 dark:text-green-300">
          <i>すべての設定が完了しました！</i>
          <div className="mt-2">
            記事の公開を始めましょう:{" "}
            <a href={ADMIN_URLS.newItem()}>
              新しい記事を追加 <span className="lh-icon-arrow-right" />
            </a>
          </div>
        </div>
      )}
      <div className="mt-8">
        <CheckListItem
          onboardState={access}
          title="ダッシュボードの保護"
        >
          <AdminProtectionDescription
            {...adminProtection}
            dashboardUrl={access.dashboardUrl}
          />
        </CheckListItem>
        <CheckListItem
          onboardState={customDomain}
          title="このサイトにカスタムドメインを使用する"
        >
          <SiteCustomDomainDescription
            dashboardUrl={customDomain.dashboardUrl}
            workerName={customDomain.workerName}
          />
        </CheckListItem>
        <CheckListItem
          onboardState={mediaStorage}
          title="メディアストレージを有効化する"
        >
          <MediaStorageDescription
            bucketName={mediaStorage.bucketName}
            dashboardUrl={mediaStorage.dashboardUrl}
            state={mediaStorage.mediaStorageState ?? "ready"}
          />
        </CheckListItem>
        {mediaStorage.ready && <CheckListItem
          onboardState={effectiveMediaDomain}
          title="メディアファイルにカスタムドメインを使用する"
        >
          <MediaDeliveryDescription
            bucketName={mediaDomain.bucketName}
            configured={Boolean(currentMediaUrl || mediaDomainSaved)}
            dashboardUrl={mediaDomain.dashboardUrl}
            error={error}
            mediaDomainUrl={mediaDomainUrl}
            onChange={(value) => {
              setMediaDomainUrl(value);
              setError("");
            }}
            onSubmit={saveMediaDomain}
            saving={saving}
            suggestedUrl={mediaDomain.suggestedUrl}
          />
        </CheckListItem>}
      </div>
    </div>
  );
}
