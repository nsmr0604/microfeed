import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {readFile} from "node:fs/promises";
import {describe, expect, it} from "vitest";

import AccountSettingsApp from "@/components/admin/account/AccountSettingsApp";
import OAuthConsentApp from "@/components/admin/api/OAuthConsentApp";

const client = {
  clientId: "client-id",
  createdAt: "2026-08-07T00:00:00.000Z",
  name: "Publishing tool",
  public: true,
  redirectUris: ["https://app.example/callback"],
  scopes: ["content:read", "content:write"],
};

describe("App access", () => {
  it("groups CLI computers and keeps suspended connections revocable", () => {
    const output = renderToStaticMarkup(React.createElement(AccountSettingsApp, {
      apiEnabled: false,
      applications: [{
        clientId: "microfeed-cli",
        name: "microfeed CLI",
        connections: [
          {
            active: true,
            connectedAt: "2026-08-07T00:00:00.000Z",
            id: "home-id",
            lastUsedAt: "2026-08-07T01:00:00.000Z",
            legacy: false,
            name: "Home Mac",
            scopes: ["content:read", "content:write"],
            updatedAt: "2026-08-07T00:00:00.000Z",
          },
          {
            active: false,
            connectedAt: "2026-08-03T00:00:00.000Z",
            id: "work-id",
            lastUsedAt: "2026-08-06T01:00:00.000Z",
            legacy: false,
            name: "Work laptop",
            scopes: ["content:read"],
            updatedAt: "2026-08-06T00:00:00.000Z",
          },
        ],
      }],
      builtInEmail: "owner@example.com",
      cloudflareAccessDetected: false,
      hostname: "feed.example.com",
      passkeys: [],
      sessions: [],
    }));
    expect(output).toContain("アプリのアクセス");
    expect(output).toContain("microfeed CLI");
    expect(output).toContain("Home Mac");
    expect(output).toContain("Work laptop");
    expect(output).toContain("停止中");
    expect(output).toContain("無効");
    expect(output).toContain("すべての接続を取り消す");
    expect(output).toContain("組み込みログイン");
    expect(output).toContain("owner@example.com");
    expect(output).toContain("パスワードを変更");
    expect(output).toContain("メールアドレスを変更");
    expect(output).not.toContain('id="account-current-password"');
    expect(output).not.toContain('id="account-new-email"');
    expect(output).not.toContain("Registered OAuth apps");
  });

  it("warns explicitly that write consent includes deletion", () => {
    const output = renderToStaticMarkup(React.createElement(OAuthConsentApp, {
      client,
      connectionName: "Home Mac",
      instanceName: "My feed",
      instanceOrigin: "https://feed.example",
      requestedScopes: ["content:read", "content:write", "offline_access"],
    }));
    expect(output).toContain("Publishing tool にこの microfeed へのアクセスを許可しますか？");
    expect(output).toContain("https://feed.example");
    expect(output).toContain("書き込み権限には、記事の削除、コンテンツの作成と公開、チャンネルコンテンツの置き換え、Pages と Site Files の管理が含まれます。");
    expect(output).toContain("Home Mac");
    expect(output).toContain("アカウント設定");
    expect(output).toContain("拒否");
    expect(output).toContain("許可");
  });

  it("separates Cloudflare Access identity from built-in controls", () => {
    const output = renderToStaticMarkup(React.createElement(AccountSettingsApp, {
      apiEnabled: true,
      applications: [],
      cloudflareAccessDetected: true,
      cloudflareAccessEmail: "owner@example.com",
      hostname: "feed.example.com",
      passkeys: [],
      sessions: [],
    }));
    expect(output).toContain("Cloudflare Access");
    expect(output).toContain("外部で管理されています");
    expect(output.match(/組み込みログインの有効化方法を確認する。/gu)).toHaveLength(2);
    expect(output).toContain(
      'href="https://docs.microfeed.org/manage/domains-and-access/#built-in-login"',
    );
    expect(output).not.toContain("パスワードを変更");
  });

  it("continues a signed application request after administrator login", async () => {
    const source = await readFile(
      new URL("../../../src/components/admin/AdminLoginApp.tsx", import.meta.url),
      "utf8",
    );
    expect(source).toContain("safeAuthorizationRedirect(response?.url)");
    expect(source).toContain("candidate.origin === window.location.origin");
  });
});
