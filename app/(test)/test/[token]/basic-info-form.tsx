"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";

// 電話番号バリデーション: ハイフンあり/なし対応、10-11桁
const phoneDigitsOnly = (phone: string) => phone.replace(/-/g, "");

interface BasicInfoFormData {
	name: string;
	age: string;
	gender: string;
	phone: string;
}

interface BasicInfoFormProps {
	token: string;
	candidateName: string;
	onComplete: () => void;
}

export function BasicInfoForm({ token, candidateName, onComplete }: BasicInfoFormProps) {
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [formErrors, setFormErrors] = useState<Record<string, string>>({});

	const { register, handleSubmit, watch, setValue } = useForm<BasicInfoFormData>({
		defaultValues: {
			name: candidateName,
			age: "",
			gender: "",
			phone: "",
		},
	});

	const validateForm = (data: BasicInfoFormData): boolean => {
		const errors: Record<string, string> = {};

		if (!data.name.trim()) {
			errors.name = "名前を入力してください";
		}

		if (data.age) {
			const ageNum = parseInt(data.age);
			if (isNaN(ageNum) || ageNum < 18 || ageNum > 100) {
				errors.age = "18歳以上100歳以下で入力してください";
			}
		}

		if (data.phone) {
			const digits = phoneDigitsOnly(data.phone);
			if (digits.length < 10 || digits.length > 11) {
				errors.phone = "電話番号は10-11桁で入力してください";
			}
		}

		setFormErrors(errors);
		return Object.keys(errors).length === 0;
	};

	const onSubmit = async (data: BasicInfoFormData) => {
		if (!validateForm(data)) return;

		setIsSubmitting(true);
		setError(null);

		try {
			const response = await fetch(`/api/test/${token}/basic-info`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					name: data.name,
					age: data.age ? parseInt(data.age) : null,
					gender: data.gender || null,
					phone: data.phone || null,
				}),
			});

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.message || "基本情報の保存に失敗しました");
			}

			onComplete();
		} catch (err) {
			setError(err instanceof Error ? err.message : "基本情報の保存に失敗しました");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="flex min-h-screen items-center justify-center p-4">
			<Card className="w-full max-w-lg">
				<CardHeader className="text-center">
					<CardTitle className="text-2xl">基本情報の入力</CardTitle>
					<CardDescription>
						テストを開始する前に、基本情報をご入力ください。
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
						<div className="space-y-2">
							<Label htmlFor="name">お名前 *</Label>
							<Input
								id="name"
								{...register("name")}
								placeholder="山田 太郎"
							/>
							{formErrors.name && (
								<p className="text-sm text-destructive">{formErrors.name}</p>
							)}
						</div>

						<div className="space-y-2">
							<Label htmlFor="age">年齢</Label>
							<Input
								id="age"
								type="number"
								min={18}
								max={100}
								{...register("age")}
								placeholder="25"
							/>
							{formErrors.age && (
								<p className="text-sm text-destructive">{formErrors.age}</p>
							)}
						</div>

						<div className="space-y-2">
							<Label htmlFor="gender">性別</Label>
							<Select
								value={watch("gender")}
								onValueChange={(value) => setValue("gender", value)}
							>
								<SelectTrigger>
									<SelectValue placeholder="選択してください" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="male">男性</SelectItem>
									<SelectItem value="female">女性</SelectItem>
									<SelectItem value="other">その他</SelectItem>
									<SelectItem value="prefer_not_to_say">回答しない</SelectItem>
								</SelectContent>
							</Select>
						</div>

						<div className="space-y-2">
							<Label htmlFor="phone">電話番号</Label>
							<Input
								id="phone"
								type="tel"
								{...register("phone")}
								placeholder="090-1234-5678"
							/>
							{formErrors.phone && (
								<p className="text-sm text-destructive">{formErrors.phone}</p>
							)}
						</div>

						{error && (
							<Alert variant="destructive">
								<AlertDescription>{error}</AlertDescription>
							</Alert>
						)}

						<Button
							type="submit"
							className="w-full"
							size="lg"
							disabled={isSubmitting}
						>
							{isSubmitting ? "保存中..." : "次へ進む"}
						</Button>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
