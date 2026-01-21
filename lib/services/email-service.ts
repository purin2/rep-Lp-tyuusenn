/**
 * メール送信サービス
 * Resend API を使用してメールを送信
 */

export interface EmailOptions {
	to: string;
	subject: string;
	html: string;
	text?: string;
}

export interface SendInvitationParams {
	candidateName: string;
	candidateEmail: string;
	testUrl: string;
}

interface ResendResponse {
	id?: string;
	error?: {
		message: string;
		name: string;
	};
}

/**
 * メールを送信
 */
export async function sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
	const apiKey = process.env.RESEND_API_KEY;
	const fromEmail = process.env.EMAIL_FROM || "noreply@example.com";

	if (!apiKey) {
		console.error("RESEND_API_KEY is not configured");
		return {
			success: false,
			error: "Email service is not configured",
		};
	}

	try {
		const response = await fetch("https://api.resend.com/emails", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${apiKey}`,
			},
			body: JSON.stringify({
				from: fromEmail,
				to: options.to,
				subject: options.subject,
				html: options.html,
				text: options.text,
			}),
		});

		const result: ResendResponse = await response.json();

		if (!response.ok || result.error) {
			console.error("Resend API error:", result.error);
			return {
				success: false,
				error: result.error?.message || `HTTP ${response.status}`,
			};
		}

		return {
			success: true,
			messageId: result.id,
		};
	} catch (error) {
		console.error("Email send error:", error);
		return {
			success: false,
			error: error instanceof Error ? error.message : "Unknown error",
		};
	}
}

/**
 * 招待メールのHTMLテンプレート
 */
function getInvitationEmailHtml(params: SendInvitationParams): string {
	return `
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>プログラミングテストのご案内</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      text-align: center;
      border-radius: 8px 8px 0 0;
    }
    .content {
      background: #f9fafb;
      padding: 30px;
      border: 1px solid #e5e7eb;
      border-top: none;
    }
    .button {
      display: inline-block;
      background: #667eea;
      color: white !important;
      padding: 14px 28px;
      text-decoration: none;
      border-radius: 6px;
      font-weight: bold;
      margin: 20px 0;
    }
    .info-box {
      background: white;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      padding: 20px;
      margin: 20px 0;
    }
    .info-item {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      border-bottom: 1px solid #f3f4f6;
    }
    .info-item:last-child {
      border-bottom: none;
    }
    .warning {
      background: #fef3c7;
      border: 1px solid #f59e0b;
      border-radius: 6px;
      padding: 15px;
      margin: 20px 0;
      font-size: 14px;
    }
    .footer {
      text-align: center;
      padding: 20px;
      color: #6b7280;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1 style="margin: 0; font-size: 24px;">プログラミングテストのご案内</h1>
  </div>

  <div class="content">
    <p><strong>${params.candidateName}</strong> 様</p>

    <p>採用テストへのご参加ありがとうございます。<br>
    以下のボタンからテストを開始してください。</p>

    <div style="text-align: center;">
      <a href="${params.testUrl}" class="button">テストを開始する</a>
    </div>

    <div class="info-box">
      <div class="info-item">
        <span>制限時間</span>
        <strong>100分</strong>
      </div>
      <div class="info-item">
        <span>問題数</span>
        <strong>7問</strong>
      </div>
      <div class="info-item">
        <span>配点</span>
        <strong>合計1100点</strong>
      </div>
    </div>

    <div class="warning">
      <strong>⚠️ 注意事項</strong>
      <ul style="margin: 10px 0 0 0; padding-left: 20px;">
        <li>このURLは1回限り有効です</li>
        <li>テスト開始後は制限時間内に完了してください</li>
        <li>AIの使用は許可されています</li>
        <li>問題の内容を外部に共有しないでください</li>
      </ul>
    </div>

    <p style="font-size: 14px; color: #6b7280;">
      ボタンが動作しない場合は、以下のURLをブラウザに直接貼り付けてください：<br>
      <a href="${params.testUrl}" style="color: #667eea; word-break: break-all;">${params.testUrl}</a>
    </p>
  </div>

  <div class="footer">
    <p>このメールは自動送信されています。</p>
    <p>ご不明な点がございましたら、採用担当者までお問い合わせください。</p>
  </div>
</body>
</html>
  `.trim();
}

/**
 * 招待メールのテキスト版
 */
function getInvitationEmailText(params: SendInvitationParams): string {
	return `
${params.candidateName} 様

採用テストへのご参加ありがとうございます。
以下のURLからテストを開始してください。

テストURL: ${params.testUrl}

【テスト概要】
- 制限時間: 100分
- 問題数: 7問
- 配点: 合計1100点

【注意事項】
- このURLは1回限り有効です
- テスト開始後は制限時間内に完了してください
- AIの使用は許可されています
- 問題の内容を外部に共有しないでください

ご不明な点がございましたら、採用担当者までお問い合わせください。

※ このメールは自動送信されています。
  `.trim();
}

/**
 * 候補者に招待メールを送信
 */
export async function sendInvitationEmail(params: SendInvitationParams): Promise<{ success: boolean; messageId?: string; error?: string }> {
	const html = getInvitationEmailHtml(params);
	const text = getInvitationEmailText(params);

	return sendEmail({
		to: params.candidateEmail,
		subject: "【採用テスト】プログラミングテストのご案内",
		html,
		text,
	});
}
