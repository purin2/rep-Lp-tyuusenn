"use client";

import { useState, useCallback } from "react";
import Papa, { type ParseResult } from "papaparse";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
	Upload,
	FileSpreadsheet,
	AlertCircle,
	CheckCircle,
	Download,
	Loader2,
	X,
	AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";

interface CsvRow {
	name: string;
	email: string;
	age?: string;
	gender?: string;
	phone?: string;
	career?: string;
	notes?: string;
	sourceUrl?: string;
}

interface ValidationError {
	row: number;
	field: string;
	message: string;
}

interface DuplicateWarning {
	row: number;
	email: string;
	existingName: string;
}

interface ImportResult {
	success: number;
	failed: number;
	errors: Array<{ row: number; error: string }>;
}

interface CsvImportDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => void;
}

const REQUIRED_COLUMNS = ["name", "email"];
const OPTIONAL_COLUMNS = ["age", "gender", "phone", "career", "notes", "sourceUrl"];
const ALL_COLUMNS = [...REQUIRED_COLUMNS, ...OPTIONAL_COLUMNS];

const GENDER_MAP: Record<string, string> = {
	"男性": "male",
	"女性": "female",
	"その他": "other",
	"回答しない": "prefer_not_to_say",
	"male": "male",
	"female": "female",
	"other": "other",
	"prefer_not_to_say": "prefer_not_to_say",
};

export function CsvImportDialog({
	open,
	onOpenChange,
	onSuccess,
}: CsvImportDialogProps) {
	const [step, setStep] = useState<"upload" | "preview" | "result">("upload");
	const [parsedData, setParsedData] = useState<CsvRow[]>([]);
	const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
	const [duplicateWarnings, setDuplicateWarnings] = useState<DuplicateWarning[]>([]);
	const [isCheckingDuplicates, setIsCheckingDuplicates] = useState(false);
	const [isImporting, setIsImporting] = useState(false);
	const [sendEmail, setSendEmail] = useState(false);
	const [importResult, setImportResult] = useState<ImportResult | null>(null);

	const resetState = () => {
		setStep("upload");
		setParsedData([]);
		setValidationErrors([]);
		setDuplicateWarnings([]);
		setIsCheckingDuplicates(false);
		setIsImporting(false);
		setSendEmail(false);
		setImportResult(null);
	};

	const handleClose = () => {
		resetState();
		onOpenChange(false);
	};

	const validateEmail = (email: string): boolean => {
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		return emailRegex.test(email);
	};

	const validatePhone = (phone: string): boolean => {
		if (!phone) return true;
		const cleaned = phone.replace(/[-\s]/g, "");
		return /^\d{10,11}$/.test(cleaned);
	};

	const validateUrl = (url: string): boolean => {
		if (!url) return true;
		try {
			new URL(url);
			return true;
		} catch {
			return false;
		}
	};

	const checkDatabaseDuplicates = async (data: CsvRow[]): Promise<DuplicateWarning[]> => {
		const validEmails = data
			.map((row, idx) => ({ email: row.email?.trim().toLowerCase(), row: idx + 2 }))
			.filter((item) => item.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.email));

		if (validEmails.length === 0) return [];

		try {
			const response = await fetch("/api/admin/candidates/check-duplicates", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ emails: validEmails.map((e) => e.email) }),
			});

			if (!response.ok) {
				console.error("重複チェックAPIエラー");
				return [];
			}

			const result = await response.json();
			const duplicates: Record<string, string> = result.duplicates;

			return validEmails
				.filter((item) => duplicates[item.email])
				.map((item) => ({
					row: item.row,
					email: item.email,
					existingName: duplicates[item.email],
				}));
		} catch (error) {
			console.error("重複チェックエラー:", error);
			return [];
		}
	};

	const validateData = (data: CsvRow[]): ValidationError[] => {
		const errors: ValidationError[] = [];
		const emails = new Set<string>();

		data.forEach((row, index) => {
			const rowNum = index + 2; // 1-indexed + header row

			// 必須項目チェック
			if (!row.name?.trim()) {
				errors.push({ row: rowNum, field: "name", message: "名前は必須です" });
			}

			if (!row.email?.trim()) {
				errors.push({ row: rowNum, field: "email", message: "メールアドレスは必須です" });
			} else if (!validateEmail(row.email)) {
				errors.push({ row: rowNum, field: "email", message: "無効なメールアドレス形式です" });
			} else if (emails.has(row.email.toLowerCase())) {
				errors.push({ row: rowNum, field: "email", message: "メールアドレスが重複しています" });
			} else {
				emails.add(row.email.toLowerCase());
			}

			// オプション項目チェック
			if (row.age && (isNaN(Number(row.age)) || Number(row.age) < 0 || Number(row.age) > 150)) {
				errors.push({ row: rowNum, field: "age", message: "年齢は0〜150の数値で入力してください" });
			}

			if (row.gender && !GENDER_MAP[row.gender]) {
				errors.push({
					row: rowNum,
					field: "gender",
					message: "性別は「男性」「女性」「その他」「回答しない」のいずれかを入力してください",
				});
			}

			if (row.phone && !validatePhone(row.phone)) {
				errors.push({ row: rowNum, field: "phone", message: "電話番号は10〜11桁の数字で入力してください" });
			}

			if (row.sourceUrl && !validateUrl(row.sourceUrl)) {
				errors.push({ row: rowNum, field: "sourceUrl", message: "無効なURL形式です" });
			}
		});

		return errors;
	};

	const onDrop = useCallback((acceptedFiles: File[]) => {
		const file = acceptedFiles[0];
		if (!file) return;

		Papa.parse<CsvRow>(file, {
			header: true,
			skipEmptyLines: true,
			complete: async (results: ParseResult<CsvRow>) => {
				// 必須カラムの存在チェック
				const headers = results.meta.fields || [];
				const missingColumns = REQUIRED_COLUMNS.filter(col => !headers.includes(col));

				if (missingColumns.length > 0) {
					toast.error(`必須カラムが不足しています: ${missingColumns.join(", ")}`);
					return;
				}

				const data = results.data as CsvRow[];
				setParsedData(data);

				const errors = validateData(data);
				setValidationErrors(errors);
				setStep("preview");

				// データベース重複チェック
				setIsCheckingDuplicates(true);
				const warnings = await checkDatabaseDuplicates(data);
				setDuplicateWarnings(warnings);
				setIsCheckingDuplicates(false);
			},
			error: (error: Error) => {
				toast.error(`CSVファイルの読み込みに失敗しました: ${error.message}`);
			},
		});
	}, [validateData, checkDatabaseDuplicates]);

	const { getRootProps, getInputProps, isDragActive } = useDropzone({
		onDrop,
		accept: {
			"text/csv": [".csv"],
		},
		maxFiles: 1,
	});

	const handleDownloadTemplate = () => {
		const headers = ALL_COLUMNS.join(",");
		const example = "山田太郎,taro.yamada@example.com,30,男性,090-1234-5678,○○大学卒業,メモ内容,https://example.com";
		const csv = `${headers}\n${example}`;

		const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
		const link = document.createElement("a");
		link.href = URL.createObjectURL(blob);
		link.download = "候補者インポートテンプレート.csv";
		link.click();
	};

	const handleImport = async () => {
		if (validationErrors.length > 0) {
			toast.error("バリデーションエラーを解消してからインポートしてください");
			return;
		}

		setIsImporting(true);

		try {
			const importData = parsedData.map((row) => ({
				name: row.name.trim(),
				email: row.email.trim(),
				age: row.age ? Number(row.age) : undefined,
				gender: row.gender ? GENDER_MAP[row.gender] : undefined,
				phone: row.phone?.trim() || undefined,
				career: row.career?.trim() || undefined,
				notes: row.notes?.trim() || undefined,
				sourceUrl: row.sourceUrl?.trim() || undefined,
			}));

			const response = await fetch("/api/admin/candidates/import", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					candidates: importData,
					sendEmail,
				}),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "インポートに失敗しました");
			}

			const result: ImportResult = await response.json();
			setImportResult(result);
			setStep("result");

			if (result.success > 0) {
				onSuccess();
			}
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "インポートに失敗しました");
		} finally {
			setIsImporting(false);
		}
	};

	const renderUploadStep = () => (
		<>
			<DialogHeader>
				<DialogTitle>候補者一括インポート</DialogTitle>
				<DialogDescription>
					CSVファイルから候補者を一括登録します。
				</DialogDescription>
			</DialogHeader>

			<div className="space-y-4">
				<div
					{...getRootProps()}
					className={`
						border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
						transition-colors
						${isDragActive
							? "border-primary bg-primary/5"
							: "border-muted-foreground/25 hover:border-primary/50"
						}
					`}
				>
					<input {...getInputProps()} />
					<Upload className="mx-auto h-12 w-12 text-muted-foreground" />
					<p className="mt-4 text-sm text-muted-foreground">
						{isDragActive
							? "ここにファイルをドロップ"
							: "CSVファイルをドラッグ＆ドロップ、またはクリックして選択"
						}
					</p>
				</div>

				<Button
					variant="outline"
					onClick={handleDownloadTemplate}
					className="w-full"
				>
					<Download className="mr-2 h-4 w-4" />
					CSVテンプレートをダウンロード
				</Button>

				<Alert>
					<FileSpreadsheet className="h-4 w-4" />
					<AlertTitle>CSVファイル形式</AlertTitle>
					<AlertDescription className="text-xs">
						<p>必須項目: name, email</p>
						<p>任意項目: age, gender, phone, career, notes, sourceUrl</p>
						<p>性別: 男性, 女性, その他, 回答しない</p>
					</AlertDescription>
				</Alert>
			</div>

			<DialogFooter>
				<Button variant="outline" onClick={handleClose}>
					キャンセル
				</Button>
			</DialogFooter>
		</>
	);

	const renderPreviewStep = () => (
		<>
			<DialogHeader>
				<DialogTitle>インポートプレビュー</DialogTitle>
				<DialogDescription>
					{parsedData.length}件の候補者データを確認してください。
				</DialogDescription>
			</DialogHeader>

			{validationErrors.length > 0 && (
				<Alert variant="destructive">
					<AlertCircle className="h-4 w-4" />
					<AlertTitle>バリデーションエラー</AlertTitle>
					<AlertDescription>
						<ScrollArea className="h-32 mt-2">
							<ul className="text-xs space-y-1">
								{validationErrors.map((err, idx) => (
									<li key={idx}>
										行 {err.row}: {err.field} - {err.message}
									</li>
								))}
							</ul>
						</ScrollArea>
					</AlertDescription>
				</Alert>
			)}

			{isCheckingDuplicates && (
				<Alert>
					<Loader2 className="h-4 w-4 animate-spin" />
					<AlertTitle>重複チェック中</AlertTitle>
					<AlertDescription>
						既存候補者との重複を確認しています...
					</AlertDescription>
				</Alert>
			)}

			{!isCheckingDuplicates && duplicateWarnings.length > 0 && (
				<Alert className="border-yellow-500 bg-yellow-50">
					<AlertTriangle className="h-4 w-4 text-yellow-600" />
					<AlertTitle className="text-yellow-800">既存候補者との重複</AlertTitle>
					<AlertDescription className="text-yellow-700">
						<ScrollArea className="h-24 mt-2">
							<ul className="text-xs space-y-1">
								{duplicateWarnings.map((warn, idx) => (
									<li key={idx}>
										行 {warn.row}: {warn.email} - 既存候補者「{warn.existingName}」と重複（インポート時にスキップされます）
									</li>
								))}
							</ul>
						</ScrollArea>
					</AlertDescription>
				</Alert>
			)}

			<ScrollArea className="h-64">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead className="w-12">#</TableHead>
							<TableHead>名前</TableHead>
							<TableHead>メール</TableHead>
							<TableHead>年齢</TableHead>
							<TableHead>性別</TableHead>
							<TableHead>電話番号</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{parsedData.map((row, idx) => {
							const rowNum = idx + 2;
							const rowErrors = validationErrors.filter((e) => e.row === rowNum);
							const rowDuplicates = duplicateWarnings.filter((w) => w.row === rowNum);
							const hasError = rowErrors.length > 0;
							const hasDuplicate = rowDuplicates.length > 0;

							return (
								<TableRow
									key={idx}
									className={
										hasError
											? "bg-destructive/10"
											: hasDuplicate
												? "bg-yellow-50"
												: ""
									}
								>
									<TableCell className="font-mono text-xs">
										{idx + 1}
										{hasError && (
											<AlertCircle className="h-3 w-3 text-destructive inline ml-1" />
										)}
										{!hasError && hasDuplicate && (
											<AlertTriangle className="h-3 w-3 text-yellow-600 inline ml-1" />
										)}
									</TableCell>
									<TableCell className="font-medium">{row.name}</TableCell>
									<TableCell className="text-xs">
										{row.email}
										{hasDuplicate && (
											<Badge variant="outline" className="ml-1 text-yellow-600 border-yellow-600">
												重複
											</Badge>
										)}
									</TableCell>
									<TableCell>{row.age || "-"}</TableCell>
									<TableCell>{row.gender || "-"}</TableCell>
									<TableCell className="text-xs">{row.phone || "-"}</TableCell>
								</TableRow>
							);
						})}
					</TableBody>
				</Table>
			</ScrollArea>

			<div className="flex items-center space-x-2">
				<Checkbox
					id="sendEmail"
					checked={sendEmail}
					onCheckedChange={(checked) => setSendEmail(checked === true)}
				/>
				<Label htmlFor="sendEmail" className="text-sm">
					インポート後に招待メールを送信する
				</Label>
			</div>

			<DialogFooter>
				<Button variant="outline" onClick={() => setStep("upload")}>
					戻る
				</Button>
				<Button
					onClick={handleImport}
					disabled={validationErrors.length > 0 || isImporting}
				>
					{isImporting ? (
						<>
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
							インポート中...
						</>
					) : (
						<>
							<Upload className="mr-2 h-4 w-4" />
							インポート実行
						</>
					)}
				</Button>
			</DialogFooter>
		</>
	);

	const renderResultStep = () => (
		<>
			<DialogHeader>
				<DialogTitle>インポート結果</DialogTitle>
			</DialogHeader>

			<div className="space-y-4">
				<div className="flex gap-4">
					<div className="flex-1 p-4 rounded-lg bg-green-50 text-center">
						<CheckCircle className="mx-auto h-8 w-8 text-green-600" />
						<p className="mt-2 text-2xl font-bold text-green-600">
							{importResult?.success ?? 0}
						</p>
						<p className="text-sm text-green-600">成功</p>
					</div>
					<div className="flex-1 p-4 rounded-lg bg-red-50 text-center">
						<X className="mx-auto h-8 w-8 text-red-600" />
						<p className="mt-2 text-2xl font-bold text-red-600">
							{importResult?.failed ?? 0}
						</p>
						<p className="text-sm text-red-600">失敗</p>
					</div>
				</div>

				{importResult?.errors && importResult.errors.length > 0 && (
					<Alert variant="destructive">
						<AlertCircle className="h-4 w-4" />
						<AlertTitle>エラー詳細</AlertTitle>
						<AlertDescription>
							<ScrollArea className="h-32 mt-2">
								<ul className="text-xs space-y-1">
									{importResult.errors.map((err, idx) => (
										<li key={idx}>
											行 {err.row}: {err.error}
										</li>
									))}
								</ul>
							</ScrollArea>
						</AlertDescription>
					</Alert>
				)}
			</div>

			<DialogFooter>
				<Button onClick={handleClose}>閉じる</Button>
			</DialogFooter>
		</>
	);

	return (
		<Dialog open={open} onOpenChange={handleClose}>
			<DialogContent className="sm:max-w-2xl">
				{step === "upload" && renderUploadStep()}
				{step === "preview" && renderPreviewStep()}
				{step === "result" && renderResultStep()}
			</DialogContent>
		</Dialog>
	);
}
