# LLM Browser - MCP Server
# Playwright公式イメージをベースに使用
FROM mcr.microsoft.com/playwright:v1.58.2-noble

WORKDIR /app

# package.jsonをコピーして依存関係をインストール
COPY package*.json ./
RUN npm ci --only=production=false

# ソースコードをコピー
COPY tsconfig.json ./
COPY src ./src

# ビルド
RUN npm run build

# MCPサーバーはstdin/stdoutで通信するため、インタラクティブモードで実行
# docker run -i で実行する必要がある
CMD ["node", "dist/index.js"]
