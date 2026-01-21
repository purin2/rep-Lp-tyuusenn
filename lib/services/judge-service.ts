/**
 * Judge0 API連携サービス
 * コードの実行とテストケースの判定を行う
 */

export interface ExecutionResult {
	status: "accepted" | "wrong_answer" | "time_limit" | "runtime_error" | "compilation_error" | "pending";
	stdout?: string;
	stderr?: string;
	compile_output?: string;
	time?: string;
	memory?: number;
	message?: string;
}

interface Judge0Submission {
	source_code: string;
	language_id: number;
	stdin: string;
	expected_output?: string;
	cpu_time_limit?: number;
	memory_limit?: number;
}

interface Judge0Response {
	token?: string;
	stdout?: string;
	stderr?: string;
	compile_output?: string;
	message?: string;
	time?: string;
	memory?: number;
	status?: {
		id: number;
		description: string;
	};
}

// Judge0 言語ID マッピング
// https://ce.judge0.com/languages/
const LANGUAGE_MAP: Record<string, number> = {
	javascript: 63, // Node.js (12.14.0)
	typescript: 74, // TypeScript (3.7.4)
	python: 71, // Python (3.8.1)
	python3: 71,
	java: 62, // Java (OpenJDK 13.0.1)
	cpp: 54, // C++ (GCC 9.2.0)
	"c++": 54,
	c: 50, // C (GCC 9.2.0)
	ruby: 72, // Ruby (2.7.0)
	go: 60, // Go (1.13.5)
	rust: 73, // Rust (1.40.0)
	php: 68, // PHP (7.4.1)
	swift: 83, // Swift (5.2.3)
	kotlin: 78, // Kotlin (1.3.70)
	csharp: 51, // C# (Mono 6.6.0.161)
	"c#": 51,
};

// Judge0 ステータスID マッピング
// https://ce.judge0.com/statuses/
const STATUS_MAP: Record<number, ExecutionResult["status"]> = {
	1: "pending", // In Queue
	2: "pending", // Processing
	3: "accepted", // Accepted
	4: "wrong_answer", // Wrong Answer
	5: "time_limit", // Time Limit Exceeded
	6: "compilation_error", // Compilation Error
	7: "runtime_error", // Runtime Error (SIGSEGV)
	8: "runtime_error", // Runtime Error (SIGXFSZ)
	9: "runtime_error", // Runtime Error (SIGFPE)
	10: "runtime_error", // Runtime Error (SIGABRT)
	11: "runtime_error", // Runtime Error (NZEC)
	12: "runtime_error", // Runtime Error (Other)
	13: "runtime_error", // Internal Error
	14: "runtime_error", // Exec Format Error
};

/**
 * 言語名からJudge0の言語IDを取得
 */
export function getLanguageId(language: string): number {
	const normalizedLang = language.toLowerCase().trim();
	const id = LANGUAGE_MAP[normalizedLang];
	if (!id) {
		// デフォルトはJavaScript
		console.warn(`Unknown language: ${language}, defaulting to JavaScript`);
		return LANGUAGE_MAP.javascript;
	}
	return id;
}

/**
 * Judge0のステータスIDを内部ステータスにマッピング
 */
export function mapStatus(statusId: number): ExecutionResult["status"] {
	return STATUS_MAP[statusId] || "runtime_error";
}

/**
 * コードを実行し結果を取得
 */
export async function submitCode(
	code: string,
	language: string,
	input: string,
	expectedOutput?: string
): Promise<ExecutionResult> {
	const apiUrl = process.env.JUDGE0_API_URL || "https://judge0-ce.p.rapidapi.com";
	const apiKey = process.env.JUDGE0_API_KEY;

	if (!apiKey) {
		console.error("JUDGE0_API_KEY is not configured");
		return {
			status: "runtime_error",
			message: "Code execution service is not configured",
		};
	}

	const languageId = getLanguageId(language);

	const submission: Judge0Submission = {
		source_code: Buffer.from(code).toString("base64"),
		language_id: languageId,
		stdin: Buffer.from(input).toString("base64"),
		cpu_time_limit: 10, // 10秒
		memory_limit: 256000, // 256MB
	};

	if (expectedOutput) {
		submission.expected_output = Buffer.from(expectedOutput).toString("base64");
	}

	try {
		// Submit code
		const submitResponse = await fetch(`${apiUrl}/submissions?base64_encoded=true&wait=false`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"X-RapidAPI-Host": "judge0-ce.p.rapidapi.com",
				"X-RapidAPI-Key": apiKey,
			},
			body: JSON.stringify(submission),
		});

		if (!submitResponse.ok) {
			const errorText = await submitResponse.text();
			console.error("Judge0 submit error:", errorText);
			return {
				status: "runtime_error",
				message: `Failed to submit code: ${submitResponse.status}`,
			};
		}

		const submitResult: Judge0Response = await submitResponse.json();
		const token = submitResult.token;

		if (!token) {
			return {
				status: "runtime_error",
				message: "Failed to get submission token",
			};
		}

		// Poll for result (最大30秒)
		const maxAttempts = 15;
		const pollInterval = 2000; // 2秒

		for (let attempt = 0; attempt < maxAttempts; attempt++) {
			await new Promise((resolve) => setTimeout(resolve, pollInterval));

			const resultResponse = await fetch(
				`${apiUrl}/submissions/${token}?base64_encoded=true&fields=*`,
				{
					headers: {
						"X-RapidAPI-Host": "judge0-ce.p.rapidapi.com",
						"X-RapidAPI-Key": apiKey,
					},
				}
			);

			if (!resultResponse.ok) {
				continue;
			}

			const result: Judge0Response = await resultResponse.json();

			if (!result.status || result.status.id <= 2) {
				// Still processing
				continue;
			}

			// 結果をデコード
			const decodeBase64 = (str?: string) => {
				if (!str) return undefined;
				try {
					return Buffer.from(str, "base64").toString("utf-8");
				} catch {
					return str;
				}
			};

			return {
				status: mapStatus(result.status.id),
				stdout: decodeBase64(result.stdout)?.trim(),
				stderr: decodeBase64(result.stderr),
				compile_output: decodeBase64(result.compile_output),
				time: result.time,
				memory: result.memory,
				message: result.message,
			};
		}

		return {
			status: "time_limit",
			message: "Execution timed out while polling for result",
		};
	} catch (error) {
		console.error("Judge0 API error:", error);
		return {
			status: "runtime_error",
			message: error instanceof Error ? error.message : "Unknown error",
		};
	}
}

/**
 * 単純なテストケース実行（結果の比較）
 */
export async function runTestCase(
	code: string,
	language: string,
	input: string,
	expectedOutput: string
): Promise<{
	passed: boolean;
	result: ExecutionResult;
	actualOutput?: string;
}> {
	const result = await submitCode(code, language, input);

	if (result.status !== "accepted" && result.status !== "wrong_answer") {
		return {
			passed: false,
			result,
			actualOutput: result.stdout,
		};
	}

	// 出力を比較（末尾の空白・改行を除去して比較）
	const actualOutput = result.stdout?.trim() || "";
	const expected = expectedOutput.trim();

	const passed = actualOutput === expected;

	return {
		passed,
		result: {
			...result,
			status: passed ? "accepted" : "wrong_answer",
		},
		actualOutput,
	};
}
