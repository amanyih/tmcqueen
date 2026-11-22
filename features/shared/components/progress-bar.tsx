import { Progress } from "@/components/ui/progress";

type ProgressBarProps = {
	value: number;
};

export function ProgressBar({ value }: ProgressBarProps) {
	return (
		<Progress
			className="h-[3px] w-full overflow-hidden rounded-full bg-border [&>div]:bg-primary"
			value={value}
		/>
	);
}
