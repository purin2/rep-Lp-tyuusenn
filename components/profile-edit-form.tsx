"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import type { Candidate } from "@/db/schema";

interface ProfileFormData {
	career: string;
	notes: string;
	sourceUrl: string;
}

interface ProfileEditFormProps {
	candidate: Candidate;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => void;
}

export function ProfileEditForm({
	candidate,
	open,
	onOpenChange,
	onSuccess,
}: ProfileEditFormProps) {
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [urlError, setUrlError] = useState<string | null>(null);

	const { register, handleSubmit, reset } = useForm<ProfileFormData>({
		defaultValues: {
			career: candidate.career ?? "",
			notes: candidate.notes ?? "",
			sourceUrl: candidate.sourceUrl ?? "",
		},
	});

	const validateUrl = (url: string): boolean => {
		if (!url) return true;
		try {
			new URL(url);
			return true;
		} catch {
			return false;
		}
	};

	const onSubmit = async (data: ProfileFormData) => {
		setUrlError(null);

		if (data.sourceUrl && !validateUrl(data.sourceUrl)) {
			setUrlError("有効なURLを入力してください");
			return;
		}

		setIsSubmitting(true);

		try {
			const response = await fetch(`/api/admin/candidates/${candidate.id}/profile`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(data),
			});

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.message || "プロフィールの更新に失敗しました");
			}

			toast.success("プロフィールを更新しました");
			onOpenChange(false);
			onSuccess();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "プロフィールの更新に失敗しました");
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleClose = () => {
		reset({
			career: candidate.career ?? "",
			notes: candidate.notes ?? "",
			sourceUrl: candidate.sourceUrl ?? "",
		});
		setUrlError(null);
		onOpenChange(false);
	};

	return (
		<Dialog open={open} onOpenChange={handleClose}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>プロフィール編集</DialogTitle>
					<DialogDescription>
						候補者の追加情報を編集します。
					</DialogDescription>
				</DialogHeader>

				<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="career">経歴</Label>
						<Textarea
							id="career"
							{...register("career")}
							placeholder="例: 〇〇大学卒業、株式会社△△にて3年勤務"
							rows={4}
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor="notes">メモ</Label>
						<Textarea
							id="notes"
							{...register("notes")}
							placeholder="候補者に関するメモ"
							rows={3}
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor="sourceUrl">候補者ページURL</Label>
						<Input
							id="sourceUrl"
							type="url"
							{...register("sourceUrl")}
							placeholder="https://example.com/profile/123"
						/>
						{urlError && (
							<p className="text-sm text-destructive">{urlError}</p>
						)}
						<p className="text-xs text-muted-foreground">
							スカウト媒体等の候補者ページへのリンク
						</p>
					</div>

					<DialogFooter>
						<Button type="button" variant="outline" onClick={handleClose}>
							キャンセル
						</Button>
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting ? "保存中..." : "保存"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
