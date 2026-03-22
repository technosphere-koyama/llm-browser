# LLM Browser

LLMが高速に操作できるブラウザ自動化ツール。MCPプロトコルを通じて、スクリーンショットなしでDOM構造を直接取得・操作できます。

## 特徴

- **高速なDOM取得**: スクリーンショット解析不要、構造化されたJSON形式でページ状態を取得
- **MCPプロトコル対応**: Claude Codeや他のMCP対応LLMから直接操作可能
- **セマンティックな要素情報**: アクセシビリティツリー、フォーム構造、リンク情報を自動抽出
- **効率的なアクション**: セレクタベースのクリック、入力、スクロール操作

## インストール

### 方法1: Dockerで実行（推奨）

環境を汚さずに実行できます。

```bash
docker build -t llm-browser:latest .
```

`~/.claude/settings.json` に追加:

```json
{
  "mcpServers": {
    "llm-browser": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "llm-browser:latest"]
    }
  }
}
```

### 方法2: 直接実行

```bash
npm install
npx playwright install chromium
npm run build
```

`~/.claude/settings.json` に追加:

```json
{
  "mcpServers": {
    "llm-browser": {
      "command": "node",
      "args": ["/path/to/llm-browser/dist/index.js"]
    }
  }
}
```

## 利用可能なツール

### セッション管理

| ツール | 説明 |
|--------|------|
| `browser_create_session` | ブラウザセッションを作成 |
| `browser_close_session` | セッションを閉じる |

### ナビゲーション

| ツール | 説明 |
|--------|------|
| `browser_navigate` | URLに移動 |
| `browser_back` | 戻る |
| `browser_forward` | 進む |
| `browser_reload` | 再読み込み |

### DOM検査（高速）

| ツール | 説明 |
|--------|------|
| `browser_get_state` | ページ状態を取得（URL、タイトル、フォーム、リンク、インタラクティブ要素） |
| `browser_query` | CSSセレクタで要素を検索 |
| `browser_find_text` | テキストで要素を検索 |
| `browser_accessibility_tree` | アクセシビリティツリーを取得 |

### アクション

| ツール | 説明 |
|--------|------|
| `browser_click` | 要素をクリック |
| `browser_type` | テキストを入力 |
| `browser_fill` | 入力欄を埋める |
| `browser_select` | ドロップダウンを選択 |
| `browser_check` | チェックボックスを操作 |
| `browser_scroll` | スクロール |
| `browser_hover` | ホバー |
| `browser_press` | キーを押す |
| `browser_wait` | 要素の出現を待つ |

### その他

| ツール | 説明 |
|--------|------|
| `browser_screenshot` | スクリーンショット（必要時のみ） |
| `browser_evaluate` | JavaScript実行 |

## 使用例

```
# ブラウザセッションを作成
browser_create_session

# ページに移動
browser_navigate url="https://example.com"

# ページ状態を取得（フォーム、リンク、ボタンなど）
browser_get_state

# フォームに入力
browser_fill selector="#email" value="test@example.com"
browser_fill selector="#password" value="password123"

# ボタンをクリック
browser_click selector="button[type='submit']"

# 結果を確認
browser_get_state
```

## 開発

```bash
# 開発モード
npm run dev

# ビルド
npm run build

# テスト
npm test
```

## アーキテクチャ

```
src/
├── index.ts           # エントリポイント
├── mcp/
│   └── server.ts      # MCPサーバー実装
├── browser/
│   ├── manager.ts     # ブラウザセッション管理
│   ├── dom-extractor.ts # DOM構造抽出
│   └── actions.ts     # ブラウザアクション
└── types/
    └── index.ts       # 型定義
```

## ライセンス

MIT
