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
| Motion | 操作へのフィードバック | 200msを基本とし、モーション軽減設定に対応する |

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

## Motion

操作に反応するアニメーションは、時間と動かし方をサイト全体で統一する。

### Motion tokens

サイト内で共通利用するモーショントークンを以下に定める。

| Token | Value | Purpose |
| --- | --- | --- |
| `motion-duration-feedback` | `200ms` | Hover、Focus、Active、状態変更への応答時間 |
| `ease-feedback` | `cubic-bezier(0.4, 0, 0.2, 1)` | 操作への応答に使う標準イージング |
| `motion-distance-press` | `1px` | Active時に要素を押し込む距離 |
| `motion-distance-directional` | `0.25rem` | アイコンを遷移方向へ動かす距離 |

| Target | Duration | Easing | Behavior |
| --- | --- | --- | --- |
| 色、背景、境界線 | `motion-duration-feedback` | `ease-feedback` | Hover、Focus、スクロール状態を補間する |
| 下線 | `motion-duration-feedback` | `ease-feedback` | 文字から4px下、太さ2pxで左から右へ伸ばす |
| アイコン | `motion-duration-feedback` | `ease-feedback` | `motion-distance-directional`だけ遷移方向へ移動する |
| Active | `motion-duration-feedback` | `ease-feedback` | 要素全体を`motion-distance-press`だけ下へ移動する |

- レイアウトを変えるアニメーションは避け、`transform`、色、背景色、境界線色を使う。
- 同じ役割のリンクとボタンは、下線の位置、時間、イージングを揃える。
- Focusはアニメーションだけに依存せず、Focusリングを常に表示する。
- `prefers-reduced-motion: reduce`では、操作に反応する遷移を即時に切り替える。
- 常時動く装飾は情報を担わせず、画面外、モバイル、モーション軽減設定で停止する。
