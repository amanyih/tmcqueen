import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";

interface FAQProps {
	question: string;
	answer: string;
	value: string;
}

const FAQList: FAQProps[] = [
	{
		question: "How can I improve my typing speed?",
		answer:
			"You can improve your typing speed by practicing regularly with our typing practice mode. Track your progress and aim for consistency.",
		value: "item-1",
	},
	{
		question: "What is the Typing Race feature?",
		answer:
			"The Typing Race allows you to compete against other users in real time. Type the given text accurately and quickly to win the race.",
		value: "item-2",
	},
	{
		question: "Do I need to sign up to race?",
		answer:
			"You can browse races as a guest; signing in is only needed to join or start one. Practice never needs an account — your last guest result is saved when you sign in.",
		value: "item-3",
	},
	{
		question: "Can I create a race and invite others to my race?",
		answer:
			"Absolutely. Start a race in one click and invite your friends — or anyone, by their exact @username.",
		value: "item-4",
	},
	{
		question: "Is this typing test free to use?",
		answer:
			"Yes! All our features, including practice mode and typing races, are completely free to use.",
		value: "item-5",
	},
	{
		question: "Do I need to sign up to use the platform?",
		answer:
			"No, you can start typing right away without signing up. However, creating an account will allow you to save your stats and track progress.",
		value: "item-6",
	},
	{
		question: "Can I see my typing statistics?",
		answer:
			"Yes. Every test shows your WPM, accuracy and consistency. Signed-in racers also get a profile with progress charts, personal bests and badges.",
		value: "item-7",
	},
	{
		question: "Which languages can I practice in?",
		answer:
			"Fifteen and counting, for both practice and races, including right-to-left and non-Latin scripts. Those work with your system's keyboard input method.",
		value: "item-8",
	},
];

export const FAQ = () => {
	return (
		<section id="faq" className="space-y-2">
			<h2 className="text-xl font-semibold tracking-tight">Questions</h2>

			<Accordion type="single" collapsible className="w-full AccordionRoot">
				{FAQList.map(({ question, answer, value }: FAQProps) => (
					<AccordionItem key={value} value={value}>
						<AccordionTrigger className="text-left">
							{question}
						</AccordionTrigger>

						<AccordionContent>{answer}</AccordionContent>
					</AccordionItem>
				))}
			</Accordion>
		</section>
	);
};
