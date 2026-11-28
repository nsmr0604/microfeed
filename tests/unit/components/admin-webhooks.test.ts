import {readFileSync} from "node:fs";

import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe, expect, it} from "vitest";

import AdminWebhookSidebar from "@/components/admin/webhooks/AdminWebhookSidebar";
import WebhookDeliveriesApp from "@/components/admin/webhooks/WebhookDeliveriesApp";
import WebhookEndpointsApp from "@/components/admin/webhooks/WebhookEndpointsApp";
import WebhookEventExplorerApp from "@/components/admin/webhooks/WebhookEventExplorerApp";
import WebhookOverviewApp from "@/components/admin/webhooks/WebhookOverviewApp";
import {getAdminNavigationItems} from "@/shared/AdminNavigation";
import {NAV_ITEMS} from "@/shared/Constants";
import {ADMIN_WEBHOOK_PAGES} from "@/shared/AdminWebhookNavigation";
import {WEBHOOK_QUICKSTARTS} from "@/shared/WebhookQuickstarts";

const deployment = {
  deployedAt: "2026-08-14T12:00:00.000Z",
  protected: true,
};

const endpoint = {
  consecutiveTerminalFailures: 10,
  createdAt: "2026-08-14T12:00:00.000Z",
  events: ["item.published" as const],
  id: "whe_one",
  name: "Publishing agent",
  status: "auto_paused" as const,
  updatedAt: "2026-08-14T12:00:00.000Z",
  url: "https://automation.example.com/webhook",
};

describe("Webhook Admin", () => {
  it("places Webhooks after MCP in the top-level navigation", () => {
    const items = getAdminNavigationItems("admin", NAV_ITEMS.WEBHOOKS, {
      requiredOk: true,
    });
    expect(items.map(({name}) => name)).toEqual([
      "ホーム",
      "チャンネルを編集",
      "すべての記事",
      "ページ",
      "タグ",
      "サイトファイル",
      "API",
      "MCP サーバー",
      "Webhook",
      "設定",
    ]);
    expect(items.find(({id}) => id === NAV_ITEMS.WEBHOOKS)).toMatchObject({
      active: true,
      url: "/admin/webhooks/",
    });
  });

  it("renders the standalone overview, endpoint, and delivery navigation", () => {
    expect(ADMIN_WEBHOOK_PAGES.map(({name}) => name)).toEqual([
      "Overview",
      "Endpoints",
      "Event explorer",
      "Deliveries",
    ]);
    const output = renderToStaticMarkup(React.createElement(AdminWebhookSidebar, {
      data: {
        activePage: "endpoints",
        backUrl: "/admin/",
        deployment,
        pageUrls: {
          deliveries: "/admin/webhooks/deliveries/",
          endpoints: "/admin/webhooks/endpoints/",
          event_explorer: "/admin/webhooks/events/",
          overview: "/admin/webhooks/",
        },
      },
    }));
    expect(output).toContain("Overview");
    expect(output).toContain("Endpoints");
    expect(output).toContain("Event explorer");
    expect(output).toContain("Deliveries");
    expect(output).toContain('aria-current="page"');
  });

  it("renders exact payload discovery and safe Event Explorer actions", () => {
    const output = renderToStaticMarkup(React.createElement(
      WebhookEventExplorerApp,
      {
        endpoints: [endpoint],
        initialEndpointId: endpoint.id,
        initialEventType: "page.published",
        localPrintAvailable: true,
      },
    ));
    expect(output).toContain("生成された例");
    expect(output).toContain("現在のコンテンツ");
    expect(output).toContain("生の JSON をコピー");
    expect(output).toContain("整形済み JSON をコピー");
    expect(output).toContain("ローカル開発で出力");
    expect(output).toContain("購読設定が一致しません");
    expect(output).toContain("1,000 件の 1 日あたりの予算");
    expect(output).toContain('aria-label="ペイロード JSON"');
    expect(output).toContain("language-json");
    expect(output).not.toContain("Endpoint quickstart");

    const activeEndpoint = {
      ...endpoint,
      id: "whe_active_latest",
      name: "Latest active endpoint",
      status: "active" as const,
    };
    const defaultEndpointOutput = renderToStaticMarkup(React.createElement(
      WebhookEventExplorerApp,
      {
        endpoints: [
          {...endpoint, id: "whe_disabled_newest", status: "disabled" as const},
          activeEndpoint,
          {...activeEndpoint, id: "whe_active_older", name: "Older active endpoint"},
        ],
        localPrintAvailable: false,
      },
    ));
    expect(defaultEndpointOutput).toContain(
      '<option value="whe_active_latest" selected="">Latest active endpoint — active</option>',
    );
  });

  it("shows cost, failure, event, and setup guidance on the overview", () => {
    const output = renderToStaticMarkup(React.createElement(WebhookOverviewApp, {
      overview: {
        activeEndpoints: 1,
        alerts: [{
          createdAt: "2026-08-14T12:00:00.000Z",
          id: 1,
          kind: "fanout_limit",
          message: "Fanout was suppressed.",
        }],
        dailyLimit: 1_000,
        deliveriesToday: 250,
        enabled: true,
        infrastructureState: "enabled",
        endpointLimit: 20,
        endpoints: 2,
        estimatedQueueOperationsToday: 750,
        recentFailures: 1,
      },
    }));
    expect(output).toContain("2 件設定済み");
    expect(output).toContain("1 件有効 · 上限 20");
    expect(output).toContain("250 / 1,000 使用済み");
    expect(output).toContain("750 件利用可能 · 00:00 UTC にリセット");
    expect(output).toContain("予算を変更");
    expect(output).toContain("本日の推定 Queue 操作数");
    expect(output).toContain("Fanout was suppressed.");
    expect(output).toContain("調整処理は 1 時間ごと");
    expect(output).toContain("クリーンアップは 1 日 1 回実行されます");
    expect(output).toContain("Webhook の有効化と停止");
    expect(output).toContain("Standard Webhooks");
    expect(output).toContain("最初のエンドポイントを作成してテストする");
    expect(output).toContain("ノーコードでテスト");
    expect(output).toContain("コードで作成");
    const quickstartSection = output.slice(
      output.indexOf("最初のエンドポイントを作成してテストする"),
      output.indexOf("Webhook を安全に使用する"),
    );
    expect(quickstartSection.match(/<details /gu)).toHaveLength(4);
    expect(quickstartSection).not.toContain("<details open");
    expect(output).toContain("yarn microfeed webhook listen --tunnel");
    expect(output).toContain("一時的な公開 Webhook エンドポイント");
    expect(output).toContain("https://…trycloudflare.com/webhook");
    expect(output).toContain('href="/admin/webhooks/endpoints/"');
    expect(output).toContain("一時的な Webhook リスナーを起動する");
    expect(output).toContain("Webhook エンドポイントを作成する");
    expect(output).toContain("署名シークレットを入力する");
    expect(output).toContain("テストイベントを送信して確認する");
    expect(output).toContain("Quick Tunnel は稼働保証がなく");
    expect(output).toContain(
      'href="/admin/webhooks/events/?event=webhook.test"',
    );
    expect(output).not.toContain(".microfeed/webhooks/");
    expect(output).not.toContain("Receiver language");
    expect(output).not.toContain("Open endpoint quickstart");
    expect(output).not.toContain("Endpoint quickstart");
    expect(output).toContain("コンテンツ自動化ガイド");

    const publicCodeOutput = renderToStaticMarkup(React.createElement(
      WebhookOverviewApp,
      {
        initialQuickstartMode: "code",
        overview: {
          activeEndpoints: 1,
          alerts: [],
          dailyLimit: 1_000,
          deliveriesToday: 0,
          enabled: true,
          infrastructureState: "enabled",
          endpointLimit: 20,
          endpoints: 1,
          estimatedQueueOperationsToday: 0,
          recentFailures: 0,
        },
      },
    ));
    expect(publicCodeOutput).toContain("https://hooks.example.com/webhook");
    expect(publicCodeOutput).toContain("0.0.0.0");
    expect(publicCodeOutput).toContain("process.env.PORT");
    expect(publicCodeOutput).not.toContain(
      'app.listen(3000, &quot;127.0.0.1&quot;',
    );

    const disabledOutput = renderToStaticMarkup(React.createElement(
      WebhookOverviewApp,
      {
        instanceName: "personal",
        overview: {
          activeEndpoints: 0,
          alerts: [],
          dailyLimit: 1_000,
          deliveriesToday: 0,
          enabled: false,
          infrastructureState: "unprovisioned",
          endpointLimit: 20,
          endpoints: 0,
          estimatedQueueOperationsToday: 0,
          recentFailures: 0,
        },
      },
    ));
    expect(disabledOutput).toContain("通常のデプロイでは Webhook はオフのままです");
    expect(disabledOutput).toContain(
      "npx @microfeed/cli manage deploy --enable-webhooks --instance personal",
    );
    expect(disabledOutput).toContain("Production 環境の Webhook を有効化");

    const retainedOutput = renderToStaticMarkup(React.createElement(
      WebhookOverviewApp,
      {
        instanceName: "personal",
        overview: {
          activeEndpoints: 0,
          alerts: [],
          dailyLimit: 1_000,
          deliveriesToday: 0,
          enabled: false,
          endpointLimit: 20,
          endpoints: 1,
          estimatedQueueOperationsToday: 0,
          infrastructureState: "disabled",
          recentFailures: 0,
        },
      },
    ));
    expect(retainedOutput).toContain("Production 環境の Webhook が無効です");
    expect(retainedOutput).toContain("Queue は一時停止して切り離され");
    expect(retainedOutput).toContain("Production 環境の Webhook を再度有効化");
    expect(retainedOutput).toContain(
      "npx @microfeed/cli manage deploy --enable-webhooks --instance personal",
    );
  });

  it("keeps the scaffolded receiver quickstart in local development", () => {
    const output = renderToStaticMarkup(React.createElement(WebhookOverviewApp, {
      initialQuickstartMode: "code",
      localDevelopment: true,
      overview: {
        activeEndpoints: 0,
        alerts: [],
        dailyLimit: 1_000,
        deliveriesToday: 0,
        enabled: true,
        infrastructureState: "enabled",
        endpointLimit: 20,
        endpoints: 0,
        estimatedQueueOperationsToday: 0,
        recentFailures: 0,
      },
    }));
    const quickstartSection = output.slice(
      output.indexOf("最初のエンドポイントを作成してテストする"),
      output.indexOf("Webhook を安全に使用する"),
    );
    expect(quickstartSection.match(/<details /gu)).toHaveLength(4);
    expect(output).toContain("Webhook のシミュレーションがローカルで実行中です");
    expect(output).toContain(".microfeed/webhooks/");
    expect(output).toContain("packages/cli/.microfeed/");
    expect(output).toContain(
      'href="/admin/webhooks/endpoints/?quickstart=1"',
    );
    expect(output).toContain("として保存します");
    expect(output).toContain("MICROFEED_WEBHOOK_SECRET");
    expect(output).toContain("JavaScript レシーバーを作成する");
    expect(output).toContain("JavaScript レシーバーをインストールして実行する");
    expect(output).toContain(WEBHOOK_QUICKSTARTS.javascript.scaffoldCommand);
    expect(output).toContain(WEBHOOK_QUICKSTARTS.javascript.directoryCommand);
    expect(output).toContain(WEBHOOK_QUICKSTARTS.javascript.runCommand);
    expect(output).toContain("server.cjs をコピー");
    expect(output).toContain(
      'aria-label="JavaScript Webhook レシーバーのコード"',
    );
    expect(output).toContain("language-js");
    expect(output).toContain('class="token keyword"');
    expect(output).toContain("readonly=\"\"");
    expect(output).toContain('app.listen(3000, &quot;127.0.0.1&quot;');
    expect(output).not.toContain("yarn microfeed webhook listen --tunnel");
    expect(WEBHOOK_QUICKSTARTS.javascript.scaffoldCommand).toContain(
      ".microfeed/webhooks/endpoint1 --language javascript",
    );
    expect(WEBHOOK_QUICKSTARTS.javascript.highlightLanguage).toBe("js");
    expect(WEBHOOK_QUICKSTARTS.python.scaffoldCommand).toContain(
      ".microfeed/webhooks/endpoint1 --language python",
    );
    expect(WEBHOOK_QUICKSTARTS.python.highlightLanguage).toBe("python");
    expect(WEBHOOK_QUICKSTARTS.python.installCommands).toEqual([
      "python3 -m venv .venv",
      ". .venv/bin/activate",
      "pip install -r requirements.txt",
    ]);
    expect(WEBHOOK_QUICKSTARTS.python.runCommand).toContain("python server.py");
    expect(output).toContain("追加のパスコード");
    expect(output).toContain("パスコードは不要です");

    const noCodeOutput = renderToStaticMarkup(React.createElement(
      WebhookOverviewApp,
      {
        localDevelopment: true,
        overview: {
          activeEndpoints: 0,
          alerts: [],
          dailyLimit: 1_000,
          deliveriesToday: 0,
          enabled: true,
          infrastructureState: "enabled",
          endpointLimit: 20,
          endpoints: 0,
          estimatedQueueOperationsToday: 0,
          recentFailures: 0,
        },
      },
    ));
    expect(noCodeOutput).toContain("yarn microfeed webhook listen");
    expect(noCodeOutput).toContain("http://127.0.0.1:8978/webhook");
    expect(noCodeOutput).not.toContain("--tunnel");
  });

  it("renders signing-secret, endpoint-limit, pause recovery, filters, and redelivery controls", () => {
    const endpoints = renderToStaticMarkup(React.createElement(WebhookEndpointsApp, {
      enabled: true,
      initialEndpoints: [endpoint],
    }));
    expect(endpoints).toContain("20 件中 1 件のエンドポイント枠を使用中です");
    expect(endpoints).toContain(">エンドポイントを追加</button>");
    expect(endpoints).not.toContain('id="webhook-name"');
    expect(endpoints).toContain("item.published");
    expect(endpoints).toContain("10 回連続の最終失敗");
    expect(endpoints).toContain("テストを成功させた後");
    expect(endpoints).toContain(">再開<");
    expect(endpoints).toContain("自動一時停止");
    expect(endpoints).toContain('role="switch"');
    expect(endpoints).toContain("署名シークレット");
    expect(endpoints).not.toContain(">Disable</button>");
    expect(endpoints).not.toContain(">Enable</button>");
    expect(endpoints).not.toContain(">Rotate secret</button>");
    expect(endpoints).not.toContain("Endpoint quickstart");
    const source = readFileSync(new URL(
      "../../../src/components/admin/webhooks/WebhookEndpointsApp.tsx",
      import.meta.url,
    ), "utf8");
    expect(source).toContain("署名シークレットを表示");
    expect(source).toContain("署名シークレットをコピー");
    expect(source).toContain("署名シークレットをローテーション");
    expect(source).toContain("24 時間有効");

    const activeEndpoints = renderToStaticMarkup(React.createElement(
      WebhookEndpointsApp,
      {
        enabled: true,
        initialEndpoints: [{...endpoint, status: "active" as const}],
      },
    ));
    expect(activeEndpoints).toContain("有効");
    expect(activeEndpoints).toContain('data-checked=""');
    expect(activeEndpoints).not.toContain(">Disable</button>");

    const emptyEndpoints = renderToStaticMarkup(React.createElement(WebhookEndpointsApp, {
      enabled: true,
      initialEndpoints: [],
    }));
    expect(emptyEndpoints.indexOf("エンドポイントを追加")).toBeLessThan(
      emptyEndpoints.indexOf("設定済みのエンドポイント"),
    );
    expect(emptyEndpoints).toContain('id="webhook-name"');
    expect(emptyEndpoints).toContain("ローカル開発では");
    expect(emptyEndpoints).toContain("パスコード、Bearer トークン");

    const quickstartEndpoints = renderToStaticMarkup(React.createElement(
      WebhookEndpointsApp,
      {
        enabled: true,
        initialEndpoints: [],
        initialQuickstart: true,
      },
    ));
    expect(quickstartEndpoints).toContain(
      'value="http://127.0.0.1:3000/webhook"',
    );
    const deliveries = renderToStaticMarkup(React.createElement(
      WebhookDeliveriesApp,
      {
        endpoints: [endpoint],
        initialDeliveries: [{
          attemptCount: 6,
          completedAt: "2026-08-14T12:00:00.000Z",
          createdAt: "2026-08-14T04:00:00.000Z",
          endpointId: endpoint.id,
          endpointName: endpoint.name,
          endpointUrl: endpoint.url,
          eventId: "evt_one",
          eventType: "item.published",
          id: "whd_one",
          isManual: false,
          isTest: false,
          responseStatus: 503,
          status: "failed",
        }],
      },
    ));
    expect(deliveries).toContain("すべてのエンドポイント");
    expect(deliveries).toContain("すべてのイベント");
    expect(deliveries).toContain("すべてのステータス");
    expect(deliveries).toContain("6 回の試行");
    expect(deliveries).toContain("ペイロード、相関チェーン");
    expect(deliveries).toContain("text-red-700");

    const successfulDelivery = {
      attemptCount: 1,
      completedAt: "2026-08-14T12:00:00.000Z",
      createdAt: "2026-08-14T12:00:00.000Z",
      endpointId: endpoint.id,
      endpointName: endpoint.name,
      endpointUrl: endpoint.url,
      eventId: "evt_success",
      eventType: "webhook.test" as const,
      id: "whd_success",
      isManual: false,
      isTest: true,
      responseStatus: 204,
      status: "succeeded" as const,
    };
    const successfulDetails = renderToStaticMarkup(React.createElement(
      WebhookDeliveriesApp,
      {
        endpoints: [endpoint],
        initialDeliveries: [successfulDelivery],
        initialSelected: {
          ...successfulDelivery,
          attempts: [{
            attemptNumber: 1,
            createdAt: "2026-08-14T12:00:00.000Z",
            durationMs: 25,
            outcome: "succeeded",
            responseStatus: 204,
          }],
          payload: {test: true, type: "webhook.test"},
        },
      },
    ));
    expect(successfulDetails).toContain("text-emerald-700");
    expect(successfulDetails).toContain(">succeeded</span>");
    expect(successfulDetails).toContain(">204</span>");
  });
});
