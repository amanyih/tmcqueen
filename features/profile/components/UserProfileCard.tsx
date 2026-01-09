import { Calendar, Mail, Medal, Share2, Star } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { authClient } from "@/lib/auth-client";

export function UserProfileCard() {
	const { data: session } = authClient.useSession();
	const user = session?.user;

	if (!user) {
		return null;
	}

	const joinDate = user.createdAt
		? new Date(user.createdAt).toLocaleDateString("en-US", {
				year: "numeric",
				month: "long",
				day: "numeric",
			})
		: "N/A";

	return (
		<Card className="border border-border shadow-md rounded-lg">
			<CardContent className="p-6 space-y-6">
				<div className="flex items-center gap-6">
					<Avatar className="w-24 h-24">
						<AvatarImage src={user.image ?? undefined} alt={user.name} />
						<AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
					</Avatar>

					<div className="flex flex-col justify-center space-y-2">
						<div className="flex items-center gap-8">
							<h1 className="text-3xl font-bold text-primary">{user.name}</h1>
							{/* 
                            <div className="flex items-center gap-4">
								<div className="text-2xl font-semibold flex items-center gap-2 text-secondary">
									<Medal className="w-6 h-6" />
									Rank #{999}
								</div>
								<div className="text-2xl font-semibold flex items-center gap-2 text-yellow-500">
									<Star className="w-6 h-6" />
									Rating: {0}
								</div>
							</div> */}
						</div>
					</div>
				</div>

				<Separator />

				<div>
					<h2 className="text-sm font-semibold text-secondary mb-2">
						Achievements
					</h2>
					<div className="flex gap-2 flex-wrap">
						{[].map((badge, index) => (
							<Badge
								key={index}
								variant="outline"
								className="text-sm px-4 py-1"
							>
								{badge}
							</Badge>
						))}
						<span className="text-muted-foreground text-sm">
							No achievements yet.
						</span>
					</div>
				</div>

				<Separator />

				<div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
					<div className="text-sm text-muted-foreground flex items-center gap-2">
						<Calendar className="w-4 h-4 text-muted-foreground" />
						Joined on {joinDate}
					</div>
					<div className="flex gap-3">
						<Button
							size="default"
							variant="secondary"
							className="flex items-center gap-2"
						>
							<Mail className="w-4 h-4" />
							{user.email}
						</Button>
						<Button
							size="default"
							variant="outline"
							className="flex items-center gap-2"
						>
							<Share2 className="w-4 h-4" />
							Share Profile
						</Button>
					</div>
				</div>
			</CardContent>
		</Card>
	);
}
