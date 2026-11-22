import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";

type RaceCardProps = {
	race: {
		id: string;
		name: string;
		subMode: number;
		language: string;
		status?: string;
		isPublic: boolean;
		participants: string[];
		createdAt: string;
		User?: {
			UserData?: {
				displayName?: string;
				avatar?: string;
			};
		};
	};
};

const RaceCard = ({ race }: RaceCardProps) => {
	const hostName = race.User?.UserData?.displayName || "Host";

	return (
		<Link href={`/typing/race/${race.id}`} className="block">
			<Card className="group hover:shadow-lg hover:-translate-y-1 transition-transform duration-300 border border-border bg-card/90">
				<CardHeader className="pb-2">
					<CardTitle className="flex justify-between items-center text-lg font-semibold text-primary">
						{race.name}
						<div className="text-sm bg-secondary/20 text-secondary px-2 py-1 rounded-full">
							{race.status || "WAITING"}
						</div>
					</CardTitle>

					<CardDescription className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
						<Avatar className="rounded-full h-7 w-7 border border-border">
							<AvatarImage
								src={race.User?.UserData?.avatar || ""}
								alt={hostName}
							/>
							<AvatarFallback>
								{hostName.charAt(0).toUpperCase()}
							</AvatarFallback>
						</Avatar>
						<span className="font-medium text-foreground">{hostName}</span>
					</CardDescription>
				</CardHeader>

				<CardContent className="pt-2">
					<div className="grid grid-cols-2 text-sm text-muted-foreground gap-y-2">
						<div>
							<span className="font-medium text-foreground">People</span>
							<p>{race.participants.length} participants</p>
						</div>
						<div>
							<span className="font-medium text-foreground">Date</span>
							<p>{new Date(race.createdAt).toLocaleDateString()}</p>
						</div>
						<div>
							<span className="font-medium text-foreground">Time</span>
							<p>{race.subMode} words</p>
						</div>
						<div>
							<span className="font-medium text-foreground">Difficulty</span>
							<p>{race.language}</p>
						</div>
					</div>
				</CardContent>

				<CardFooter>
					<Button
						variant="default"
						className="w-full group-hover:bg-primary/90 transition-colors"
					>
						Join Race
					</Button>
				</CardFooter>
			</Card>
		</Link>
	);
};

export { RaceCard };
