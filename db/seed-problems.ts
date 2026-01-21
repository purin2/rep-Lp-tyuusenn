import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { problems, testCases, type NewProblem, type NewTestCase } from "./schema";

config({ path: ".env.local" });

const connectionString = process.env.DATABASE_URL!;
const client = postgres(connectionString, { ssl: "require", prepare: false });
const db = drizzle(client);

// 問題データ（A〜G、合計1100点）
const problemsData: NewProblem[] = [
	{
		id: "A",
		title: "配列の合計",
		description: `## 問題

整数の配列が与えられます。配列内のすべての要素の合計を求めてください。

## 入力
- 1行目: 配列の要素数 N
- 2行目: N個の整数（スペース区切り）

## 出力
- 配列の要素の合計を1行で出力`,
		constraints: "1 ≤ N ≤ 1000\n-10^6 ≤ 各要素 ≤ 10^6",
		inputFormat: "N\na1 a2 ... aN",
		outputFormat: "sum",
		examples: [
			{ input: "5\n1 2 3 4 5", output: "15", explanation: "1+2+3+4+5=15" },
			{ input: "3\n-1 0 1", output: "0" },
		],
		points: 100,
		orderIndex: 0,
		isActive: true,
	},
	{
		id: "B",
		title: "文字列の反転",
		description: `## 問題

文字列が与えられます。その文字列を反転して出力してください。

## 入力
- 1行目: 文字列 S

## 出力
- 反転した文字列を1行で出力`,
		constraints: "1 ≤ |S| ≤ 1000\nSは英小文字のみで構成される",
		inputFormat: "S",
		outputFormat: "reversed_S",
		examples: [
			{ input: "hello", output: "olleh" },
			{ input: "abc", output: "cba" },
		],
		points: 100,
		orderIndex: 1,
		isActive: true,
	},
	{
		id: "C",
		title: "素数判定",
		description: `## 問題

整数 N が与えられます。N が素数かどうかを判定してください。

## 入力
- 1行目: 整数 N

## 出力
- N が素数なら "Yes"、そうでなければ "No" を出力`,
		constraints: "2 ≤ N ≤ 10^9",
		inputFormat: "N",
		outputFormat: "Yes または No",
		examples: [
			{ input: "7", output: "Yes", explanation: "7は素数" },
			{ input: "4", output: "No", explanation: "4=2×2なので素数ではない" },
			{ input: "1000000007", output: "Yes" },
		],
		points: 150,
		orderIndex: 2,
		isActive: true,
	},
	{
		id: "D",
		title: "二分探索",
		description: `## 問題

ソート済みの整数配列と、探索したい値が与えられます。
配列内にその値が存在するかどうかを判定し、存在する場合はそのインデックス（0-indexed）を、
存在しない場合は -1 を出力してください。

## 入力
- 1行目: 配列の要素数 N と探索する値 X
- 2行目: N個の整数（昇順ソート済み、スペース区切り）

## 出力
- 値が存在する場合はインデックス、存在しない場合は -1 を出力`,
		constraints: "1 ≤ N ≤ 10^6\n-10^9 ≤ 各要素, X ≤ 10^9",
		inputFormat: "N X\na1 a2 ... aN",
		outputFormat: "index または -1",
		examples: [
			{ input: "5 3\n1 2 3 4 5", output: "2", explanation: "3は配列の2番目（0-indexed）" },
			{ input: "5 6\n1 2 3 4 5", output: "-1", explanation: "6は配列に存在しない" },
		],
		points: 150,
		orderIndex: 3,
		isActive: true,
	},
	{
		id: "E",
		title: "最長増加部分列",
		description: `## 問題

整数の配列が与えられます。最長増加部分列（LIS: Longest Increasing Subsequence）の長さを求めてください。

増加部分列とは、元の配列から要素を選んで作った部分列で、選んだ要素が狭義単調増加（各要素が直前の要素より大きい）となるものです。

## 入力
- 1行目: 配列の要素数 N
- 2行目: N個の整数（スペース区切り）

## 出力
- 最長増加部分列の長さを1行で出力`,
		constraints: "1 ≤ N ≤ 10^5\n1 ≤ 各要素 ≤ 10^9",
		inputFormat: "N\na1 a2 ... aN",
		outputFormat: "LISの長さ",
		examples: [
			{ input: "6\n3 1 4 1 5 9", output: "4", explanation: "例: 1,4,5,9 が最長増加部分列" },
			{ input: "5\n5 4 3 2 1", output: "1", explanation: "減少列なのでLISは長さ1" },
		],
		points: 200,
		orderIndex: 4,
		isActive: true,
	},
	{
		id: "F",
		title: "グラフの最短経路",
		description: `## 問題

N頂点M辺の重み付き無向グラフが与えられます。
頂点1から頂点Nへの最短経路の長さを求めてください。
経路が存在しない場合は -1 を出力してください。

## 入力
- 1行目: 頂点数 N、辺数 M
- 2行目以降M行: 各辺の情報 u v w（頂点uと頂点vを結ぶ重みwの辺）

## 出力
- 最短経路の長さ、または -1`,
		constraints: "2 ≤ N ≤ 10^5\n0 ≤ M ≤ 2×10^5\n1 ≤ u, v ≤ N\n1 ≤ w ≤ 10^9",
		inputFormat: "N M\nu1 v1 w1\nu2 v2 w2\n...\nuM vM wM",
		outputFormat: "最短距離 または -1",
		examples: [
			{
				input: "4 4\n1 2 1\n2 3 2\n3 4 3\n1 4 10",
				output: "6",
				explanation: "1→2→3→4の経路で1+2+3=6",
			},
			{ input: "3 1\n1 2 5", output: "-1", explanation: "頂点1から頂点3への経路がない" },
		],
		points: 200,
		orderIndex: 5,
		isActive: true,
	},
	{
		id: "G",
		title: "動的計画法：ナップサック問題",
		description: `## 問題

N個の品物があり、i番目の品物の重さは w_i、価値は v_i です。
容量 W のナップサックに品物を詰めるとき、価値の合計の最大値を求めてください。
各品物は1つずつしか使えません（0-1ナップサック問題）。

## 入力
- 1行目: 品物の数 N、ナップサックの容量 W
- 2行目以降N行: 各品物の重さ w_i と価値 v_i

## 出力
- 価値の合計の最大値を1行で出力`,
		constraints: "1 ≤ N ≤ 100\n1 ≤ W ≤ 10^5\n1 ≤ w_i, v_i ≤ 10^5",
		inputFormat: "N W\nw1 v1\nw2 v2\n...\nwN vN",
		outputFormat: "最大価値",
		examples: [
			{
				input: "3 5\n2 3\n3 4\n4 5",
				output: "7",
				explanation: "品物1と品物2を選ぶ（重さ2+3=5、価値3+4=7）",
			},
			{ input: "4 8\n2 3\n3 4\n4 5\n5 6", output: "10", explanation: "品物2と品物4を選ぶ" },
		],
		points: 200,
		orderIndex: 6,
		isActive: true,
	},
];

// テストケースデータ
const testCasesData: Omit<NewTestCase, "id">[] = [
	// Problem A: 配列の合計
	{ problemId: "A", input: "5\n1 2 3 4 5", expectedOutput: "15", isSample: true, orderIndex: 0 },
	{ problemId: "A", input: "3\n-1 0 1", expectedOutput: "0", isSample: true, orderIndex: 1 },
	{ problemId: "A", input: "1\n100", expectedOutput: "100", isSample: false, orderIndex: 2 },
	{
		problemId: "A",
		input: "10\n1 1 1 1 1 1 1 1 1 1",
		expectedOutput: "10",
		isSample: false,
		orderIndex: 3,
	},

	// Problem B: 文字列の反転
	{ problemId: "B", input: "hello", expectedOutput: "olleh", isSample: true, orderIndex: 0 },
	{ problemId: "B", input: "abc", expectedOutput: "cba", isSample: true, orderIndex: 1 },
	{ problemId: "B", input: "a", expectedOutput: "a", isSample: false, orderIndex: 2 },
	{ problemId: "B", input: "racecar", expectedOutput: "racecar", isSample: false, orderIndex: 3 },

	// Problem C: 素数判定
	{ problemId: "C", input: "7", expectedOutput: "Yes", isSample: true, orderIndex: 0 },
	{ problemId: "C", input: "4", expectedOutput: "No", isSample: true, orderIndex: 1 },
	{ problemId: "C", input: "1000000007", expectedOutput: "Yes", isSample: true, orderIndex: 2 },
	{ problemId: "C", input: "2", expectedOutput: "Yes", isSample: false, orderIndex: 3 },
	{ problemId: "C", input: "1000000000", expectedOutput: "No", isSample: false, orderIndex: 4 },

	// Problem D: 二分探索
	{
		problemId: "D",
		input: "5 3\n1 2 3 4 5",
		expectedOutput: "2",
		isSample: true,
		orderIndex: 0,
	},
	{
		problemId: "D",
		input: "5 6\n1 2 3 4 5",
		expectedOutput: "-1",
		isSample: true,
		orderIndex: 1,
	},
	{
		problemId: "D",
		input: "1 1\n1",
		expectedOutput: "0",
		isSample: false,
		orderIndex: 2,
	},
	{
		problemId: "D",
		input: "3 1\n1 2 3",
		expectedOutput: "0",
		isSample: false,
		orderIndex: 3,
	},

	// Problem E: 最長増加部分列
	{ problemId: "E", input: "6\n3 1 4 1 5 9", expectedOutput: "4", isSample: true, orderIndex: 0 },
	{ problemId: "E", input: "5\n5 4 3 2 1", expectedOutput: "1", isSample: true, orderIndex: 1 },
	{
		problemId: "E",
		input: "8\n1 2 3 4 5 6 7 8",
		expectedOutput: "8",
		isSample: false,
		orderIndex: 2,
	},
	{
		problemId: "E",
		input: "7\n2 1 5 3 6 4 8",
		expectedOutput: "4",
		isSample: false,
		orderIndex: 3,
	},

	// Problem F: グラフの最短経路
	{
		problemId: "F",
		input: "4 4\n1 2 1\n2 3 2\n3 4 3\n1 4 10",
		expectedOutput: "6",
		isSample: true,
		orderIndex: 0,
	},
	{
		problemId: "F",
		input: "3 1\n1 2 5",
		expectedOutput: "-1",
		isSample: true,
		orderIndex: 1,
	},
	{
		problemId: "F",
		input: "2 1\n1 2 100",
		expectedOutput: "100",
		isSample: false,
		orderIndex: 2,
	},
	{
		problemId: "F",
		input: "3 3\n1 2 1\n2 3 1\n1 3 3",
		expectedOutput: "2",
		isSample: false,
		orderIndex: 3,
	},

	// Problem G: ナップサック問題
	{
		problemId: "G",
		input: "3 5\n2 3\n3 4\n4 5",
		expectedOutput: "7",
		isSample: true,
		orderIndex: 0,
	},
	{
		problemId: "G",
		input: "4 8\n2 3\n3 4\n4 5\n5 6",
		expectedOutput: "10",
		isSample: true,
		orderIndex: 1,
	},
	{
		problemId: "G",
		input: "2 10\n5 10\n5 10",
		expectedOutput: "20",
		isSample: false,
		orderIndex: 2,
	},
	{
		problemId: "G",
		input: "1 1\n2 100",
		expectedOutput: "0",
		isSample: false,
		orderIndex: 3,
	},
];

async function seed() {
	console.log("Seeding problems...");

	// 既存の問題を削除（cascade削除でテストケースも削除される）
	await db.delete(problems);

	// 問題を挿入
	await db.insert(problems).values(problemsData);
	console.log(`Inserted ${problemsData.length} problems`);

	// テストケースを挿入
	await db.insert(testCases).values(testCasesData);
	console.log(`Inserted ${testCasesData.length} test cases`);

	console.log("Seed completed!");
	process.exit(0);
}

seed().catch((err) => {
	console.error("Seed failed:", err);
	process.exit(1);
});
