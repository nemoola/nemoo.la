# Design

## Policy

プリミティブカラーは独自に定義せず、Digital Agency Design Systemの公式デザイントークンを参照する。
このサイトでは、プリミティブカラーを用途へ割り当てるセマンティックカラーだけを定義する。

- Package: [`@digital-go-jp/design-tokens`](https://www.npmjs.com/package/@digital-go-jp/design-tokens)
- Version: `2.0.1`
- License: MIT

## Decisions

| Decision | Purpose | Status |
| --- | --- | --- |
| Primary | ブランドと主要な操作 | `primitive-blue-600` |
| Secondary | 副次的な操作 | `primitive-blue-500` |
| Tertiary | Primaryと反対側の明度による補助 | `primitive-blue-800` |
| Background | ページとセクションの背景 | `neutral-white`のみ |
| Foreground | 本文と見出し | `neutral-black` |
| Foreground muted | 補足テキスト | `neutral-solid-gray-600` |
| Border | UIの境界線 | `neutral-solid-gray-420` |
| Link / Visited | リンクの状態 | `primitive-blue-600` / `primitive-magenta-700` |
| Navigation link | ヘッダーやメニュー内の移動 | 通常は`neutral-black`、Hover・Active時はPrimary系を使う |
| Accent | 限定的な強調 | `primitive-blue-400`を装飾限定で使う |
| Success / Error / Warning | 状態の意味 | 必要になるまで定義しない |
| Focus | フォーカス表示 | DADS標準のYellow-300とBlackを使う |

## Semantic tokens

| Token | Primitive token | Purpose |
| --- | --- | --- |
| `background` | `neutral-white` | ページの背景 |
| `primary` | `primitive-blue-600` | ブランドと主要な操作 |
| `primary-hover` | `primitive-blue-800` | 主要な操作のホバー状態 |
| `primary-active` | `primitive-blue-900` | 主要な操作のアクティブ状態 |
| `primary-foreground` | `neutral-white` | Primary上のテキスト |
| `secondary` | `primitive-blue-500` | 副次的な操作 |
| `secondary-foreground` | `neutral-black` | Secondary上のテキスト |
| `tertiary` | `primitive-blue-800` | 暗い補助色 |
| `foreground` | `neutral-black` | 本文や見出し |
| `foreground-muted` | `neutral-solid-gray-600` | 補足テキスト |
| `border` | `neutral-solid-gray-420` | 境界線 |
| `link` | `primitive-blue-600` | 未訪問のリンク |
| `link-visited` | `primitive-magenta-700` | 訪問済みのリンク |
| `navigation-link` | `neutral-black` | ナビゲーションリンクの通常状態 |
| `navigation-link-hover` | `primitive-blue-600` | ナビゲーションリンクのホバー状態 |
| `accent` | `primitive-blue-400` | 情報を担わない装飾 |
| `accent-subtle` | `primitive-blue-100` | 薄い装飾背景 |
| `focus-inner` | `neutral-black` | フォーカスリングの内側 |
| `focus-outer` | `primitive-yellow-300` | フォーカスリングの外側 |

`accent`は白とのコントラスト比が`2.84:1`のため、文字、アイコン、境界線など情報を伝える用途には使用しない。
