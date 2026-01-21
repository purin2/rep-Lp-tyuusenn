# Requirements Document

## Introduction

管理画面（protected routes）において、コンテンツが画面に収まらない場合にスクロールできない問題を解決する。また、サイドバーメニューをハンバーガーボタンで開閉できるようにし、全画面共通のヘッダーレイアウトを統一する。

## Requirements

### Requirement 1: コンテンツエリアの縦横スクロール

**Objective:** As a 管理者, I want 画面に収まらないコンテンツを縦横両方向にスクロールして閲覧できる, so that テーブルや長いフォームなど全てのコンテンツにアクセスできる

#### Acceptance Criteria

1. While コンテンツがビューポートの高さを超える場合, the 管理画面 shall コンテンツエリアに縦スクロールバーを表示する
2. While コンテンツがビューポートの幅を超える場合, the 管理画面 shall コンテンツエリアに横スクロールバーを表示する
3. While スクロール中, the ページヘッダー（パンくずリスト、サイドバートリガー）shall 画面上部に固定表示され続ける
4. The サイドバー shall スクロール操作の影響を受けず固定表示される

### Requirement 2: ハンバーガーメニューによるサイドバー開閉

**Objective:** As a 管理者, I want ハンバーガーボタンでサイドバーを開閉できる, so that 必要に応じてコンテンツ表示領域を広げられる

#### Acceptance Criteria

1. The 管理画面 shall 全ページのヘッダーにサイドバートリガーボタン（ハンバーガーメニュー）を表示する
2. When 管理者がサイドバートリガーをクリックした場合, the サイドバー shall 開閉状態を切り替える
3. When 管理者がCtrl+B（またはCmd+B）を押した場合, the サイドバー shall 開閉状態を切り替える
4. The 管理画面 shall サイドバーの開閉状態をCookieに保存し、次回アクセス時に復元する

### Requirement 3: 共通ヘッダーレイアウトの統一

**Objective:** As a 管理者, I want 全ページで統一されたヘッダーレイアウトを使用したい, so that 一貫した操作体験を得られる

#### Acceptance Criteria

1. The 管理画面の全ページ shall 共通のヘッダーコンポーネントを使用する
2. The ヘッダー shall サイドバートリガー、セパレーター、パンくずリストを含む
3. The ヘッダー shall 高さ64pxで固定表示される（サイドバー折りたたみ時は48px）
4. When モバイル表示の場合, the サイドバートリガー shall シートメニューを開閉する

### Requirement 4: レイアウトの安定性

**Objective:** As a 管理者, I want ブラウザのリサイズや様々な画面サイズでもレイアウトが崩れない, so that どのデバイスでも快適に使用できる

#### Acceptance Criteria

1. The 管理画面 shall ブラウザウィンドウのリサイズ時にレイアウトを維持する
2. While テーブルなどの横幅が広いコンテンツを表示している場合, the コンテンツ shall 横スクロールで全体を閲覧可能にする
3. The 管理画面 shall 画面全体（body）のスクロールを無効化し、コンテンツエリア内スクロールのみを許可する
