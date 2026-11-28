import {type FormEvent, useState} from "react";
import {
  KeyRoundIcon,
  LaptopIcon,
  LoaderCircleIcon,
  MonitorSmartphoneIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserRoundIcon,
} from "lucide-react";

import {authClient} from "@/client/auth-client";
import {showToast} from "@/client/ToastUtils";
import type {
  AccountPasskeySummary,
  AccountSessionSummary,
} from "@/shared/Account";
import type {OAuthApplicationAccessSummary} from "@/shared/OAuth";
import {OAUTH_SCOPE_DESCRIPTIONS} from "@/shared/OAuth";
import {adminUrl, browserAdminPath} from "@/shared/AdminPath";
import {Button} from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";

interface Props {
  apiEnabled: boolean;
  applications: OAuthApplicationAccessSummary[];
  builtInEmail?: string;
  cloudflareAccessDetected: boolean;
  cloudflareAccessEmail?: string;
  hostname: string;
  passkeys: AccountPasskeySummary[];
  sessions: AccountSessionSummary[];
}

interface Confirmation {
  action: "add" | "delete";
  name?: string;
  passkey?: AccountPasskeySummary;
}

type CredentialDialog = "email" | "password";

const BUILT_IN_LOGIN_GUIDE_URL =
  "https://docs.microfeed.org/manage/domains-and-access/#built-in-login";

function BuiltInLoginGuideLink() {
  return (
    <a
      className="font-medium underline underline-offset-4"
      href={BUILT_IN_LOGIN_GUIDE_URL}
      rel="noopener noreferrer"
      target="_blank"
    >
      組み込みログインの有効化方法を確認する。
    </a>
  );
}

async function requestJson<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {"content-type": "application/json", ...init.headers},
  });
  const data = await response.json().catch(() => ({})) as T & {error?: string};
  if (!response.ok) throw new Error(data.error || "リクエストに失敗しました。");
  return data;
}

function dateLabel(value: string | null): string {
  if (!value) return "不明";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "不明" : date.toLocaleString();
}

function deviceLabel(userAgent: string | null): string {
  if (!userAgent) return "不明なブラウザーまたはデバイス";
  const browser = /Edg\//u.test(userAgent) ? "Edge"
    : /Firefox\//u.test(userAgent) ? "Firefox"
    : /Chrome\//u.test(userAgent) ? "Chrome"
    : /Safari\//u.test(userAgent) ? "Safari"
    : "ブラウザー";
  const device = /iPhone|iPad/u.test(userAgent) ? "iPhone または iPad"
    : /Android/u.test(userAgent) ? "Android"
    : /Macintosh/u.test(userAgent) ? "Mac"
    : /Windows/u.test(userAgent) ? "Windows"
    : /Linux/u.test(userAgent) ? "Linux"
    : "デバイス";
  return `${device} の ${browser}`;
}

function SectionCard({children, description, icon: Icon, title}: {
  children: React.ReactNode;
  description: string;
  icon: typeof UserRoundIcon;
  title: string;
}) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="border-b px-5 py-5 sm:px-6">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 rounded-lg bg-muted p-2"><Icon aria-hidden="true" className="size-4" /></span>
          <div><CardTitle>{title}</CardTitle><CardDescription className="mt-1">{description}</CardDescription></div>
        </div>
      </CardHeader>
      {children}
    </Card>
  );
}

export default function AccountSettingsApp(props: Props) {
  const [sessions, setSessions] = useState(props.sessions);
  const [applications, setApplications] = useState(props.applications);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);
  const [credentialDialog, setCredentialDialog] =
    useState<CredentialDialog | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [confirmationPassword, setConfirmationPassword] = useState("");
  const [confirmationBusy, setConfirmationBusy] = useState(false);
  const [passkeyName, setPasskeyName] = useState("");

  const accountAjax = (path: string) =>
    adminUrl(`ajax/account/${path}`, browserAdminPath());

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      await requestJson(accountAjax("password"), {
        body: JSON.stringify({
          confirmation: form.get("confirmation"),
          currentPassword: form.get("currentPassword"),
          newPassword: form.get("newPassword"),
        }),
        method: "POST",
      });
      event.currentTarget.reset();
      showToast("パスワードを変更しました。他のダッシュボードセッションはログアウトされました。", "success");
      window.location.reload();
    } catch (error) {
      showToast(error instanceof Error ? error.message : "パスワードを変更できませんでした。", "error");
    } finally {
      setPasswordBusy(false);
    }
  }

  async function changeEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      await requestJson(accountAjax("email"), {
        body: JSON.stringify({
          currentPassword: form.get("currentPassword"),
          email: form.get("email"),
        }),
        method: "POST",
      });
      window.location.assign(`${adminUrl("login", browserAdminPath())}?email_changed=1`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "メールアドレスを変更できませんでした。", "error");
      setEmailBusy(false);
    }
  }

  async function confirmPasskey() {
    if (!confirmation) return;
    setConfirmationBusy(true);
    try {
      await requestJson(accountAjax("passkeys/reauth"), {
        body: JSON.stringify({
          action: confirmation.action,
          passkeyId: confirmation.passkey?.id,
          password: confirmationPassword,
        }),
        method: "POST",
      });
      const result = confirmation.action === "add"
        ? await authClient.passkey.addPasskey({name: confirmation.name})
        : await authClient.passkey.deletePasskey({id: confirmation.passkey!.id});
      if (result.error) throw new Error(result.error.message || "Passkey の変更に失敗しました。");
      showToast(
        confirmation.action === "add" ? "Passkey を追加しました。" : "Passkey を削除しました。",
        "success",
      );
      window.location.reload();
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Passkey を変更できませんでした。", "error");
      setConfirmationBusy(false);
    }
  }

  async function renamePasskey(passkey: AccountPasskeySummary) {
    const name = window.prompt("Passkey の名前", passkey.name)?.trim();
    if (!name || name === passkey.name) return;
    if (Array.from(name).length > 64 || /[\p{Cc}\p{Cf}]/u.test(name)) {
      showToast("Passkey の名前は 1〜64 文字の表示可能な文字で入力してください。", "error");
      return;
    }
    const result = await authClient.passkey.updatePasskey({id: passkey.id, name});
    if (result.error) {
      showToast(result.error.message || "Passkey の名前を変更できませんでした。", "error");
      return;
    }
    showToast("Passkey の名前を変更しました。", "success");
    window.location.reload();
  }

  async function revokeSession(session: AccountSessionSummary) {
    if (!window.confirm(`${deviceLabel(session.userAgent)} をログアウトしますか？`)) return;
    const response = await fetch(accountAjax(`sessions/${encodeURIComponent(session.id)}`), {method: "DELETE"});
    if (!response.ok) return showToast("そのセッションを取り消せませんでした。", "error");
    setSessions((current) => current.filter(({id}) => id !== session.id));
    showToast("セッションを取り消しました。", "success");
  }

  async function revokeOthers() {
    if (!window.confirm("他のすべてのダッシュボードセッションをログアウトしますか？")) return;
    await requestJson(accountAjax("sessions/revoke-others"), {body: "{}", method: "POST"});
    setSessions((current) => current.filter(({current}) => current));
    showToast("他のセッションを取り消しました。", "success");
  }

  async function revokeConnection(clientId: string, connectionId: string | null, name: string) {
    if (!window.confirm(`「${name}」の接続を取り消しますか？`)) return;
    const id = connectionId ?? "legacy";
    const response = await fetch(accountAjax(`app-access/${encodeURIComponent(clientId)}/${encodeURIComponent(id)}`), {method: "DELETE"});
    if (!response.ok) return showToast("その接続を取り消せませんでした。", "error");
    setApplications((current) => current.map((app) => app.clientId === clientId
      ? {...app, connections: app.connections.filter((connection) => connection.id !== connectionId)}
      : app).filter((app) => app.connections.length));
    showToast("接続を取り消しました。", "success");
  }

  async function revokeApplication(clientId: string, name: string) {
    if (!window.confirm(`「${name}」のすべての接続を取り消しますか？`)) return;
    const response = await fetch(accountAjax(`app-access/${encodeURIComponent(clientId)}`), {method: "DELETE"});
    if (!response.ok) return showToast("アプリケーションのアクセスを取り消せませんでした。", "error");
    setApplications((current) => current.filter((app) => app.clientId !== clientId));
    showToast("すべてのアプリケーション接続を取り消しました。", "success");
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-8">
      <section className="scroll-mt-6" id="login-identity">
        <SectionCard description="このダッシュボードにログインできる手段と、重要な変更に使用するローカルの認証情報です。" icon={UserRoundIcon} title="ログインとアカウント情報">
          <CardContent className="grid gap-6 p-5 sm:p-6">
            {props.builtInEmail && (
              <div className="flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">組み込みログイン</p>
                  <p className="mt-1 truncate font-medium">{props.builtInEmail}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => setCredentialDialog("password")}
                    type="button"
                  >
                    パスワードを変更
                  </Button>
                  <Button
                    onClick={() => setCredentialDialog("email")}
                    type="button"
                  >
                    メールアドレスを変更
                  </Button>
                </div>
              </div>
            )}
            {props.cloudflareAccessDetected && (
              <div className="rounded-xl border p-4"><p className="text-sm text-muted-foreground">Cloudflare Access</p><p className="mt-1 font-medium">{props.cloudflareAccessEmail || "外部で認証済み"}</p><p className="mt-1 text-sm text-muted-foreground">この認証情報とそのセッションは Cloudflare Zero Trust で管理します。</p></div>
            )}
          </CardContent>
        </SectionCard>
      </section>

      <section className="scroll-mt-6" id="passkeys">
        <SectionCard description="Face ID、Touch ID、Windows Hello、セキュリティキー、パスワードマネージャーでログインできます。" icon={KeyRoundIcon} title="Passkey">
          <CardContent className="p-0">
            {props.builtInEmail ? (
              <>
                {props.passkeys.length ? <ul className="divide-y">{props.passkeys.map((passkey) => (
                  <li className="flex flex-wrap items-center justify-between gap-4 p-5 sm:px-6" key={passkey.id}>
                    <div><p className="font-medium">{passkey.name}</p><p className="mt-1 text-sm text-muted-foreground">{passkey.provider || passkey.deviceType || "認証器"} · {passkey.backedUp ? "同期済み" : "デバイス固定"} · {dateLabel(passkey.createdAt)} に追加</p></div>
                    <div className="flex gap-2"><Button onClick={() => void renamePasskey(passkey)} size="sm" type="button" variant="outline">名前を変更</Button><Button onClick={() => { setConfirmationPassword(""); setConfirmation({action: "delete", passkey}); }} size="sm" type="button" variant="destructive"><Trash2Icon aria-hidden="true" /> 削除</Button></div>
                  </li>
                ))}</ul> : <p className="p-6 text-sm text-muted-foreground">Passkey が登録されていません。</p>}
                <CardFooter className="flex-col items-start gap-3 border-t p-5 sm:px-6">
                  <div className="flex w-full flex-wrap gap-2"><Input aria-label="新しい Passkey の名前" className="max-w-xs" maxLength={64} onChange={(event) => setPasskeyName(event.target.value)} placeholder="例: MacBook Touch ID" value={passkeyName} /><Button disabled={!passkeyName.trim()} onClick={() => { setConfirmationPassword(""); setConfirmation({action: "add", name: passkeyName.trim()}); }} type="button">Passkey を追加</Button></div>
                  <p className="text-sm text-muted-foreground">Passkey は <strong className="text-foreground">{props.hostname}</strong> に紐づきます。サイトのアドレスが変更された場合は、パスワードでアクセスを回復し、新しい Passkey を追加してください。</p>
                </CardFooter>
              </>
            ) : <p className="p-6 text-sm text-muted-foreground">Passkey には組み込みログインが必要です。このダッシュボードは Cloudflare Access のみを使用しています。 <BuiltInLoginGuideLink /></p>}
          </CardContent>
        </SectionCard>
      </section>

      <section className="scroll-mt-6" id="active-sessions">
        <SectionCard description="現在組み込みログインでサインインしているブラウザーです。セッショントークンは表示されません。" icon={MonitorSmartphoneIcon} title="アクティブなセッション">
          <CardContent className="p-0">
            {props.builtInEmail && sessions.length ? <ul className="divide-y">{sessions.map((session) => (
              <li className="flex flex-wrap items-center justify-between gap-4 p-5 sm:px-6" key={session.id}>
                <div className="flex gap-3"><LaptopIcon aria-hidden="true" className="mt-1 size-5 text-muted-foreground" /><div><p className="font-medium">{deviceLabel(session.userAgent)} {session.current && <span className="ml-2 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-400">現在のセッション</span>}</p><p className="mt-1 text-sm text-muted-foreground">IP {session.ipAddress || "利用不可"} · 開始 {dateLabel(session.createdAt)} · 最終更新 {dateLabel(session.updatedAt)} · 有効期限 {dateLabel(session.expiresAt)}</p></div></div>
                {!session.current && <Button onClick={() => void revokeSession(session)} size="sm" type="button" variant="outline">取り消す</Button>}
              </li>
            ))}</ul> : <p className="p-6 text-sm text-muted-foreground">{props.cloudflareAccessDetected && !props.builtInEmail ? "Cloudflare Access のセッションは外部で管理されています。" : "アクティブな組み込みセッションはありません。"}</p>}
          </CardContent>
          {props.builtInEmail && sessions.some(({current}) => !current) && <CardFooter className="border-t p-5 sm:px-6"><Button onClick={() => void revokeOthers()} type="button" variant="outline">他のすべてのセッションを取り消す</Button></CardFooter>}
        </SectionCard>
      </section>

      <section className="scroll-mt-6" id="app-access">
        <SectionCard description="この microfeed を管理することを許可したアプリケーションです。microfeed CLI を実行した各コンピューターは個別の接続として扱われます。" icon={ShieldCheckIcon} title="アプリのアクセス">
          <CardContent className="p-0">
            {props.builtInEmail ? applications.length ? <div className="divide-y">{applications.map((application) => (
              <div className="p-5 sm:p-6" key={application.clientId}>
                <div className="flex flex-wrap items-start justify-between gap-4"><div><h3 className="font-semibold">{application.name}</h3><p className="mt-1 text-sm text-muted-foreground">{application.connections.length} 件の接続</p></div>{application.connections.length > 1 && <Button onClick={() => void revokeApplication(application.clientId, application.name)} size="sm" type="button" variant="destructive">すべての接続を取り消す</Button>}</div>
                <ul className="mt-4 grid gap-3">{application.connections.map((connection) => {
                  const status = !props.apiEnabled && connection.active ? "停止中" : connection.active ? "有効" : "無効";
                  return <li className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4" key={connection.id ?? "legacy"}><div><p className="font-medium">{connection.name}</p><p className="mt-1 text-sm text-muted-foreground">{status} · 接続日時 {dateLabel(connection.connectedAt)} · 最終利用 {dateLabel(connection.lastUsedAt)}</p><ul className="mt-2 flex flex-wrap gap-1.5">{connection.scopes.map((scope) => <li className="rounded-full bg-muted px-2 py-1 text-xs" key={scope}>{OAUTH_SCOPE_DESCRIPTIONS[scope] ?? scope}</li>)}</ul></div><Button onClick={() => void revokeConnection(application.clientId, connection.id, connection.name)} size="sm" type="button" variant="outline">取り消す</Button></li>;
                })}</ul>
                {application.connections.length === 1 && <Button className="mt-4" onClick={() => void revokeApplication(application.clientId, application.name)} size="sm" type="button" variant="destructive">すべての接続を取り消す</Button>}
              </div>
            ))}</div> : <p className="p-6 text-sm text-muted-foreground">許可されているアプリケーションはありません。<code>microfeed login</code> で接続すると microfeed CLI を追加できます。</p> : <p className="p-6 text-sm text-muted-foreground">アプリのアクセスには組み込みログインが必要です。 <BuiltInLoginGuideLink /></p>}
          </CardContent>
        </SectionCard>
      </section>

      <Dialog
        open={credentialDialog === "password"}
        onOpenChange={(open) => {
          if (!open && !passwordBusy) setCredentialDialog(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <form className="grid gap-5" onSubmit={changePassword}>
            <DialogHeader>
              <DialogTitle>パスワードを変更</DialogTitle>
              <DialogDescription>
                このブラウザーとアプリのアクセスは有効なままです。他のダッシュボードセッションはログアウトされます。
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-3">
              <Label htmlFor="account-current-password">現在のパスワード</Label>
              <Input autoComplete="current-password" autoFocus id="account-current-password" name="currentPassword" required type="password" />
              <Label htmlFor="account-new-password">新しいパスワード</Label>
              <Input autoComplete="new-password" id="account-new-password" minLength={12} name="newPassword" required type="password" />
              <Label htmlFor="account-confirm-password">新しいパスワード（確認）</Label>
              <Input autoComplete="new-password" id="account-confirm-password" minLength={12} name="confirmation" required type="password" />
            </div>
            <DialogFooter>
              <Button disabled={passwordBusy} onClick={() => setCredentialDialog(null)} type="button" variant="outline">キャンセル</Button>
              <Button disabled={passwordBusy} type="submit">
                {passwordBusy && <LoaderCircleIcon aria-hidden="true" className="animate-spin" />}
                {passwordBusy ? "変更中…" : "パスワードを変更"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={credentialDialog === "email"}
        onOpenChange={(open) => {
          if (!open && !emailBusy) setCredentialDialog(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <form className="grid gap-5" onSubmit={changeEmail}>
            <DialogHeader>
              <DialogTitle>メールアドレスを変更</DialogTitle>
              <DialogDescription>
                すべての組み込みダッシュボードセッションからログアウトされます。アプリのアクセスは許可されたままです。
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-3">
              <Label htmlFor="account-new-email">新しいメールアドレス</Label>
              <Input autoComplete="email" autoFocus id="account-new-email" name="email" required type="email" />
              <Label htmlFor="account-email-password">現在のパスワード</Label>
              <Input autoComplete="current-password" id="account-email-password" name="currentPassword" required type="password" />
            </div>
            <DialogFooter>
              <Button disabled={emailBusy} onClick={() => setCredentialDialog(null)} type="button" variant="outline">キャンセル</Button>
              <Button disabled={emailBusy} type="submit">
                {emailBusy && <LoaderCircleIcon aria-hidden="true" className="animate-spin" />}
                {emailBusy ? "変更中…" : "メールアドレスを変更"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(confirmation)} onOpenChange={(open) => { if (!open && !confirmationBusy) setConfirmation(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>パスワードを確認</DialogTitle><DialogDescription>この確認は 5 分間有効で、この Passkey の操作にのみ使用されます。</DialogDescription></DialogHeader>
          <div className="grid gap-2"><Label htmlFor="passkey-current-password">現在のパスワード</Label><Input autoComplete="current-password" autoFocus id="passkey-current-password" onChange={(event) => setConfirmationPassword(event.target.value)} type="password" value={confirmationPassword} /></div>
          <DialogFooter><Button disabled={confirmationBusy} onClick={() => setConfirmation(null)} type="button" variant="outline">キャンセル</Button><Button disabled={confirmationBusy || !confirmationPassword} onClick={() => void confirmPasskey()} type="button">{confirmationBusy && <LoaderCircleIcon aria-hidden="true" className="animate-spin" />} {confirmation?.action === "add" ? "確認して追加" : "確認して削除"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
