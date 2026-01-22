"use client";

import { Badge } from "@/components/ui/badge";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { format } from "date-fns";
import { ja } from "date-fns/locale";

interface EmailStatusBadgeProps {
	status: "not_sent" | "sent" | "failed";
	sentAt?: Date | string | null;
}

export function EmailStatusBadge({ status, sentAt }: EmailStatusBadgeProps) {
	const getVariant = () => {
		switch (status) {
			case "sent":
				return "default";
			case "failed":
				return "destructive";
			case "not_sent":
			default:
				return "secondary";
		}
	};

	const getLabel = () => {
		switch (status) {
			case "sent":
				return "送信済み";
			case "failed":
				return "送信失敗";
			case "not_sent":
			default:
				return "未送信";
		}
	};

	const badge = (
		<Badge variant={getVariant()} className="whitespace-nowrap">
			{getLabel()}
		</Badge>
	);

	if (status === "sent" && sentAt) {
		const sentDate = typeof sentAt === "string" ? new Date(sentAt) : sentAt;
		return (
			<TooltipProvider>
				<Tooltip>
					<TooltipTrigger asChild>{badge}</TooltipTrigger>
					<TooltipContent>
						<p>送信日時: {format(sentDate, "yyyy/MM/dd HH:mm", { locale: ja })}</p>
					</TooltipContent>
				</Tooltip>
			</TooltipProvider>
		);
	}

	return badge;
}
