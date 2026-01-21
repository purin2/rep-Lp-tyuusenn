import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { problems, testCases, type NewProblem, type NewTestCase } from "./schema";

config({ path: ".env.local" });

const connectionString = process.env.DATABASE_URL!;
const client = postgres(connectionString, { ssl: "require", prepare: false });
const db = drizzle(client);

// 問題データ（A〜G、合計1100点）- 要件定義書準拠
const problemsData: NewProblem[] = [
	{
		id: "A",
		title: "配信視聴者カウント",
		description: `## 問題

配信者の高橋君は L 時から R 時に配信をすることにしました。
高橋君には N 人のリスナーがおり、i 人目のリスナーは X_i 時から Y_i 時まで配信を見ることができます。
高橋君の配信を**最初から最後まで**見ることができるリスナーは何人いるでしょうか？

## 入力形式

\`\`\`
N L R
X₁ Y₁
X₂ Y₂
…
X_N Y_N
\`\`\`

## 出力形式

高橋君の配信を最初から最後まで見ることができるリスナーの人数を1行で出力してください。`,
		constraints: `- 1 ≤ N ≤ 100
- 0 ≤ L < R ≤ 23
- 0 ≤ X_i < Y_i ≤ 23
- 入力される値はすべて整数`,
		inputFormat: "N L R\nX₁ Y₁\nX₂ Y₂\n...\nX_N Y_N",
		outputFormat: "リスナーの人数（整数）",
		examples: [
			{
				input: "5 19 22\n17 23\n20 23\n19 22\n0 23\n12 20",
				output: "3",
				explanation: "リスナー1(17-23)、リスナー3(19-22)、リスナー4(0-23)が配信(19-22)を最初から最後まで見られる",
			},
		],
		points: 100,
		orderIndex: 0,
		isActive: true,
	},
	{
		id: "B",
		title: "ランレングス圧縮の復元",
		description: `## 問題

連長圧縮（ランレングス圧縮）を復元してください。ただし、長すぎる場合には \`Too Long\` と出力してください。

N 個の文字と整数の組 (c₁, l₁), (c₂, l₂), …, (cₙ, lₙ) が与えられます。
l₁ 個の文字 c₁、l₂ 個の文字 c₂、…、lₙ 個の文字 cₙ をこの順に連結させた文字列を S とします。

S の長さが **100 以下**なら S を出力し、それを超える場合は \`Too Long\` を出力してください。

## 入力形式

\`\`\`
N
c₁ l₁
c₂ l₂
...
cₙ lₙ
\`\`\`

## 出力形式

S の長さが 100 以下なら S を、それを超える場合は \`Too Long\` を出力してください。`,
		constraints: `- 1 ≤ N ≤ 100
- 1 ≤ lᵢ ≤ 10¹⁸
- cᵢ は英小文字
- cᵢ ≠ cᵢ₊₁（連続する文字は異なる）`,
		inputFormat: "N\nc₁ l₁\nc₂ l₂\n...\ncₙ lₙ",
		outputFormat: "復元した文字列 または Too Long",
		examples: [
			{
				input: "8\nm 1\ni 1\ns 2\ni 1\ns 2\ni 1\np 2\ni 1",
				output: "mississippi",
				explanation: "m(1) + i(1) + s(2) + i(1) + s(2) + i(1) + p(2) + i(1) = mississippi",
			},
			{
				input: "2\na 50\nb 51",
				output: "Too Long",
				explanation: "合計101文字なので Too Long",
			},
		],
		points: 100,
		orderIndex: 1,
		isActive: true,
	},
	{
		id: "C",
		title: "二重回文数の総和",
		description: `## 問題

正の整数 A, N が与えられます。
1 以上 N 以下の整数のうち、**十進法でも A 進法でも回文**であるような整数の総和を求めてください。

**例**: 414 の十進法での表記は 414（回文）、八進法での表記は 636（回文）

## 入力形式

\`\`\`
A
N
\`\`\`

## 出力形式

条件を満たす整数の総和を1行で出力してください。`,
		constraints: `- 2 ≤ A ≤ 9
- 1 ≤ N ≤ 10¹²
- 答えは 2⁶³ 未満であることが保証`,
		inputFormat: "A\nN",
		outputFormat: "総和（整数）",
		examples: [
			{
				input: "8\n1000",
				output: "2155",
				explanation: "条件を満たす整数: 1, 2, 3, 4, 5, 6, 7, 9, 121, 292, 333, 373, 414, 585",
			},
		],
		points: 150,
		orderIndex: 2,
		isActive: true,
	},
	{
		id: "D",
		title: "基地局の電波強度最小化",
		description: `## 問題

数直線上に N 棟の家があり、家 i は座標 X_i に位置しています。
M 個の基地局を数直線上の任意の実数座標に設置し、それぞれに非負整数の電波強度 x を設定します。

電波強度 x の基地局からの電波が届く条件は「**基地局と家の距離が 2^x 以下**」です。

すべての家に少なくとも1つの基地局から電波が届くように設定したときの、**電波強度の総和の最小値**を求めてください。

## 入力形式

\`\`\`
N M
X_1 X_2 ... X_N
\`\`\`

## 出力形式

電波強度の総和の最小値を1行で出力してください。`,
		constraints: `- 1 ≤ M ≤ N ≤ 500000
- 1 ≤ X_i ≤ 10¹²`,
		inputFormat: "N M\nX_1 X_2 ... X_N",
		outputFormat: "電波強度の総和の最小値（整数）",
		examples: [
			{
				input: "7 3\n5 10 15 20 8 14 15",
				output: "6",
			},
		],
		points: 150,
		orderIndex: 3,
		isActive: true,
	},
	{
		id: "E",
		title: "剰余条件を満たす組の数",
		description: `## 問題

整数の組 (a, b, c) であって、以下の条件をすべて満たすものの個数を **998244353 で割ったあまり**を求めてください。

### 条件

- 1 ≤ a, b, c ≤ N
- a, b, c はすべて異なる
- a を b で割ったあまりが c に等しい（a % b == c）

## 入力形式

\`\`\`
N
\`\`\`

## 出力形式

条件を満たす組の個数を 998244353 で割ったあまりを1行で出力してください。`,
		constraints: `- 3 ≤ N ≤ 10¹²`,
		inputFormat: "N",
		outputFormat: "組の個数 mod 998244353",
		examples: [
			{
				input: "7",
				output: "12",
				explanation: "条件を満たす組: (3,2,1), (4,3,1), (5,2,1), (5,3,2), (5,4,1), (6,4,2), (6,5,1), (7,2,1), (7,3,1), (7,4,3), (7,5,2), (7,6,1)",
			},
		],
		points: 200,
		orderIndex: 4,
		isActive: true,
	},
	{
		id: "F",
		title: "木上の K ステップ移動",
		description: `## 問題

N 頂点の木と整数 K が与えられます。頂点 1 から開始し、以下の操作を繰り返します：

- 現在いる頂点から**距離が K である頂点**を1つ選び、そこに移動する

各頂点 k = 2 〜 N について、頂点 k に移動できるかを判定し、移動できる場合は最小操作回数を求めてください。

## 入力形式

\`\`\`
T
N K
u₁ v₁
u₂ v₂
...
u_{N-1} v_{N-1}
\`\`\`

（T 個のテストケースが与えられる）

## 出力形式

各テストケースについて、頂点 2, 3, ..., N への最小操作回数を空白区切りで出力してください。
移動できない場合は -1 を出力してください。`,
		constraints: `- T 個のテストケース（1 ≤ T ≤ 10⁵）
- 2 ≤ N ≤ 2×10⁵
- 1 ≤ K ≤ 20
- 全テストケースの N の合計は 2×10⁵ 以下`,
		inputFormat: "T\nN K\nu₁ v₁\n...\nu_{N-1} v_{N-1}",
		outputFormat: "各頂点への最小操作回数（-1 は移動不可）",
		examples: [
			{
				input: "1\n6 2\n1 2\n2 3\n2 4\n4 5\n5 6",
				output: "-1 1 1 -1 2",
				explanation: "頂点2,5には到達不可(-1)、頂点3,4は1回、頂点6は2回で到達",
			},
		],
		points: 200,
		orderIndex: 5,
		isActive: true,
	},
	{
		id: "G",
		title: "特急列車の最小運賃",
		description: `## 問題

東西に伸びる路線に駅 1, 2, …, N があり、駅 i は座標 x_i に位置しています。
M 種類の特急列車があり、i 種類目は：

- **乗車可能駅**: 駅 l_i 〜 r_i
- **降車可能駅**: 駅 L_i 〜 R_i
- **運賃**: 初乗り c_i + |乗車駅座標 - 降車駅座標|

駅 1 から各駅 k (2 ≤ k ≤ N) への**最小運賃**を求めてください。移動できない場合は -1 を出力。

## 入力形式

\`\`\`
N M
x_1 x_2 ... x_N
l_1 r_1 L_1 R_1 c_1
l_2 r_2 L_2 R_2 c_2
...
l_M r_M L_M R_M c_M
\`\`\`

## 出力形式

駅 2, 3, ..., N への最小運賃を空白区切りで出力してください。
移動できない場合は -1 を出力してください。`,
		constraints: `- 2 ≤ N ≤ 100000
- 1 ≤ M ≤ 100000
- 0 ≤ x_1 < x_2 < … < x_N ≤ 10¹²
- r_i < L_i または R_i < l_i（一方向のみ進む）`,
		inputFormat: "N M\nx_1 x_2 ... x_N\nl_1 r_1 L_1 R_1 c_1\n...\nl_M r_M L_M R_M c_M",
		outputFormat: "各駅への最小運賃（-1 は移動不可）",
		examples: [
			{
				input: "6 3\n0 20 50 90 110 150\n1 2 5 6 100\n1 1 2 3 10000\n6 6 1 2 30",
				output: "410 10050 -1 210 250",
			},
		],
		points: 200,
		orderIndex: 6,
		isActive: true,
	},
];

// テストケースデータ
const testCasesData: Omit<NewTestCase, "id">[] = [
	// Problem A: 配信視聴者カウント
	{
		problemId: "A",
		input: "5 19 22\n17 23\n20 23\n19 22\n0 23\n12 20",
		expectedOutput: "3",
		isSample: true,
		orderIndex: 0,
	},
	{
		problemId: "A",
		input: "3 10 15\n9 16\n10 15\n11 14",
		expectedOutput: "2",
		isSample: false,
		orderIndex: 1,
	},
	{
		problemId: "A",
		input: "4 0 23\n0 23\n0 23\n0 23\n0 23",
		expectedOutput: "4",
		isSample: false,
		orderIndex: 2,
	},
	{
		problemId: "A",
		input: "2 12 18\n13 17\n11 19",
		expectedOutput: "1",
		isSample: false,
		orderIndex: 3,
	},
	{
		problemId: "A",
		input: "1 5 10\n5 10",
		expectedOutput: "1",
		isSample: false,
		orderIndex: 4,
	},

	// Problem B: ランレングス圧縮の復元
	{
		problemId: "B",
		input: "8\nm 1\ni 1\ns 2\ni 1\ns 2\ni 1\np 2\ni 1",
		expectedOutput: "mississippi",
		isSample: true,
		orderIndex: 0,
	},
	{
		problemId: "B",
		input: "2\na 50\nb 51",
		expectedOutput: "Too Long",
		isSample: true,
		orderIndex: 1,
	},
	{
		problemId: "B",
		input: "3\na 3\nb 2\nc 1",
		expectedOutput: "aaabbc",
		isSample: false,
		orderIndex: 2,
	},
	{
		problemId: "B",
		input: "1\nz 100",
		expectedOutput: "zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz",
		isSample: false,
		orderIndex: 3,
	},
	{
		problemId: "B",
		input: "1\na 1000000000000000000",
		expectedOutput: "Too Long",
		isSample: false,
		orderIndex: 4,
	},

	// Problem C: 二重回文数の総和
	{
		problemId: "C",
		input: "8\n1000",
		expectedOutput: "2155",
		isSample: true,
		orderIndex: 0,
	},
	{
		problemId: "C",
		input: "2\n10",
		expectedOutput: "45",
		isSample: false,
		orderIndex: 1,
	},
	{
		problemId: "C",
		input: "3\n100",
		expectedOutput: "135",
		isSample: false,
		orderIndex: 2,
	},
	{
		problemId: "C",
		input: "9\n10000",
		expectedOutput: "108558",
		isSample: false,
		orderIndex: 3,
	},

	// Problem D: 基地局の電波強度最小化
	{
		problemId: "D",
		input: "7 3\n5 10 15 20 8 14 15",
		expectedOutput: "6",
		isSample: true,
		orderIndex: 0,
	},
	{
		problemId: "D",
		input: "3 1\n1 2 3",
		expectedOutput: "1",
		isSample: false,
		orderIndex: 1,
	},
	{
		problemId: "D",
		input: "5 5\n1 10 100 1000 10000",
		expectedOutput: "0",
		isSample: false,
		orderIndex: 2,
	},
	{
		problemId: "D",
		input: "4 2\n1 5 9 17",
		expectedOutput: "5",
		isSample: false,
		orderIndex: 3,
	},

	// Problem E: 剰余条件を満たす組の数
	{
		problemId: "E",
		input: "7",
		expectedOutput: "12",
		isSample: true,
		orderIndex: 0,
	},
	{
		problemId: "E",
		input: "3",
		expectedOutput: "1",
		isSample: false,
		orderIndex: 1,
	},
	{
		problemId: "E",
		input: "10",
		expectedOutput: "42",
		isSample: false,
		orderIndex: 2,
	},
	{
		problemId: "E",
		input: "100",
		expectedOutput: "7656",
		isSample: false,
		orderIndex: 3,
	},

	// Problem F: 木上の K ステップ移動
	{
		problemId: "F",
		input: "1\n6 2\n1 2\n2 3\n2 4\n4 5\n5 6",
		expectedOutput: "-1 1 1 -1 2",
		isSample: true,
		orderIndex: 0,
	},
	{
		problemId: "F",
		input: "1\n4 1\n1 2\n2 3\n3 4",
		expectedOutput: "1 2 3",
		isSample: false,
		orderIndex: 1,
	},
	{
		problemId: "F",
		input: "1\n5 3\n1 2\n2 3\n3 4\n4 5",
		expectedOutput: "-1 -1 1 -1",
		isSample: false,
		orderIndex: 2,
	},

	// Problem G: 特急列車の最小運賃
	{
		problemId: "G",
		input: "6 3\n0 20 50 90 110 150\n1 2 5 6 100\n1 1 2 3 10000\n6 6 1 2 30",
		expectedOutput: "410 10050 -1 210 250",
		isSample: true,
		orderIndex: 0,
	},
	{
		problemId: "G",
		input: "3 1\n0 100 200\n1 1 2 3 50",
		expectedOutput: "150 250",
		isSample: false,
		orderIndex: 1,
	},
	{
		problemId: "G",
		input: "4 2\n0 10 20 30\n1 2 3 4 5\n1 1 4 4 100",
		expectedOutput: "-1 25 35",
		isSample: false,
		orderIndex: 2,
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
